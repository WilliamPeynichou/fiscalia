import * as fs from "fs";
import * as path from "path";
import { Pool } from "pg";
import * as dotenv from "dotenv";
import { chunkMarkdown, chunkJson, type Chunk } from "./chunk";

dotenv.config({ path: path.join(__dirname, "../.env") });

const VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";
const VOYAGE_MODEL = "voyage-3-large";

// Compte gratuit Voyage AI : 3 RPM, 10K TPM
// Batch de 5 chunks (~2500 tokens max) + 22s entre chaque requête
const BATCH_SIZE = 5;
const DELAY_BETWEEN_BATCHES_MS = 22_000;
const MAX_RETRIES = 3;

const SKIP_DIRS = [
  "node_modules",
  ".git",
  "evals",
  "templates",
  ".next",
  "dist",
];
const SKIP_FILES = [
  "company.example.json",
  "copros.example.json",
  "marketplace.json",
  "sources.json",
  "package.json",
  "pyproject.toml",
];

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function generateEmbeddings(
  texts: string[],
  attempt = 1
): Promise<number[][]> {
  const response = await fetch(VOYAGE_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
    },
    body: JSON.stringify({ model: VOYAGE_MODEL, input: texts }),
  });

  if (response.status === 429) {
    if (attempt > MAX_RETRIES) throw new Error("Voyage AI rate limit — max retries reached");
    const wait = attempt * 30_000;
    console.log(`\n  Rate limit hit, attente ${wait / 1000}s (tentative ${attempt}/${MAX_RETRIES})...`);
    await new Promise((r) => setTimeout(r, wait));
    return generateEmbeddings(texts, attempt + 1);
  }

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Voyage AI error: ${error}`);
  }

  const data = await response.json();
  return data.data.map((item: { embedding: number[] }) => item.embedding);
}

function collectFiles(dir: string): string[] {
  const files: string[] = [];
  if (!fs.existsSync(dir)) return files;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.includes(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else if (entry.isFile() && !SKIP_FILES.includes(entry.name)) {
      const ext = path.extname(entry.name).toLowerCase();
      if (ext === ".md" || ext === ".json") files.push(fullPath);
    }
  }
  return files;
}

async function ingest() {
  const client = await pool.connect();
  const paperassePath = path.join(__dirname, "../paperasse");

  console.log("Starting ingestion from:", paperassePath);

  const files = collectFiles(paperassePath);
  console.log(`Found ${files.length} files to process`);

  const allChunks: Chunk[] = [];
  for (const filePath of files) {
    const content = fs.readFileSync(filePath, "utf-8");
    const ext = path.extname(filePath).toLowerCase();
    const relPath = path.relative(path.join(__dirname, ".."), filePath);

    const chunks =
      ext === ".md"
        ? chunkMarkdown(content, relPath)
        : chunkJson(content, relPath);

    if (chunks.length > 0) {
      console.log(`  ${relPath}: ${chunks.length} chunks`);
      allChunks.push(...chunks);
    }
  }

  const totalBatches = Math.ceil(allChunks.length / BATCH_SIZE);
  const estimatedMinutes = Math.ceil((totalBatches * DELAY_BETWEEN_BATCHES_MS) / 60_000);
  console.log(`\nTotal chunks: ${allChunks.length} → ${totalBatches} batches`);
  console.log(`Durée estimée : ~${estimatedMinutes} min (limite gratuite Voyage AI)`);
  console.log("Astuce : ajoute une CB sur dashboard.voyageai.com pour passer à 300 RPM\n");

  console.log("Clearing existing data...");
  await client.query("DELETE FROM document_embeddings");
  await client.query("DELETE FROM documents");

  console.log("Inserting chunks and generating embeddings...");

  for (let i = 0; i < allChunks.length; i += BATCH_SIZE) {
    const batch = allChunks.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;

    process.stdout.write(`  Batch ${batchNum}/${totalBatches} (${batch.length} chunks)... `);

    // Insert documents
    const documentIds: string[] = [];
    for (const chunk of batch) {
      const result = await client.query(
        `INSERT INTO documents (source_file, chunk_index, content, metadata)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [chunk.sourceFile, chunk.chunkIndex, chunk.content, JSON.stringify(chunk.metadata)]
      );
      documentIds.push(result.rows[0].id);
    }

    // Generate + insert embeddings
    const embeddings = await generateEmbeddings(batch.map((c) => c.content));
    for (let j = 0; j < batch.length; j++) {
      await client.query(
        `INSERT INTO document_embeddings (document_id, embedding) VALUES ($1, $2::vector)`,
        [documentIds[j], `[${embeddings[j].join(",")}]`]
      );
    }

    console.log("done");

    // Respect Voyage AI free tier rate limit (3 RPM)
    if (i + BATCH_SIZE < allChunks.length) {
      await new Promise((r) => setTimeout(r, DELAY_BETWEEN_BATCHES_MS));
    }
  }

  client.release();
  await pool.end();

  console.log("\nIngestion complete!");
}

ingest().catch((err) => {
  console.error("Ingestion failed:", err);
  process.exit(1);
});
