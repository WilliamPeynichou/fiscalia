import * as fs from "fs";
import * as path from "path";
import { Pool } from "pg";
import * as dotenv from "dotenv";
import { chunkMarkdown, chunkJson, type Chunk } from "./chunk";

dotenv.config({ path: path.join(__dirname, "../.env") });

const VOYAGE_API_URL = "https://api.voyageai.com/v1/embeddings";
const VOYAGE_MODEL = "voyage-3-large";
const BATCH_SIZE = 20; // Voyage AI supports up to 128 inputs per request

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

async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const response = await fetch(VOYAGE_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
    },
    body: JSON.stringify({
      model: VOYAGE_MODEL,
      input: texts,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Voyage AI error: ${error}`);
  }

  const data = await response.json();
  return data.data.map((item: { embedding: number[] }) => item.embedding);
}

function collectFiles(dir: string, baseDir: string): string[] {
  const files: string[] = [];

  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    if (SKIP_DIRS.includes(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      if (SKIP_FILES.includes(entry.name)) continue;

      const ext = path.extname(entry.name).toLowerCase();
      if (ext === ".md" || ext === ".json") {
        files.push(fullPath);
      }
    }
  }

  return files;
}

async function ingest() {
  const client = await pool.connect();
  const paperassePath = path.join(__dirname, "../paperasse");

  console.log("Starting ingestion from:", paperassePath);

  // Collect all files
  const files = collectFiles(paperassePath, paperassePath);
  console.log(`Found ${files.length} files to process`);

  // Build all chunks
  const allChunks: Chunk[] = [];

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, "utf-8");
    const ext = path.extname(filePath).toLowerCase();
    const relPath = path.relative(path.join(__dirname, ".."), filePath);

    let chunks: Chunk[] = [];
    if (ext === ".md") {
      chunks = chunkMarkdown(content, relPath);
    } else if (ext === ".json") {
      chunks = chunkJson(content, relPath);
    }

    if (chunks.length > 0) {
      console.log(`  ${relPath}: ${chunks.length} chunks`);
      allChunks.push(...chunks);
    }
  }

  console.log(`\nTotal chunks: ${allChunks.length}`);

  // Clear existing data
  console.log("\nClearing existing data...");
  await client.query("DELETE FROM document_embeddings");
  await client.query("DELETE FROM documents");

  // Insert chunks and generate embeddings in batches
  console.log("Inserting chunks and generating embeddings...");

  for (let i = 0; i < allChunks.length; i += BATCH_SIZE) {
    const batch = allChunks.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatches = Math.ceil(allChunks.length / BATCH_SIZE);

    process.stdout.write(
      `  Batch ${batchNum}/${totalBatches} (${batch.length} chunks)... `
    );

    // Insert documents
    const documentIds: string[] = [];
    for (const chunk of batch) {
      const result = await client.query(
        `INSERT INTO documents (source_file, chunk_index, content, metadata)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          chunk.sourceFile,
          chunk.chunkIndex,
          chunk.content,
          JSON.stringify(chunk.metadata),
        ]
      );
      documentIds.push(result.rows[0].id);
    }

    // Generate embeddings
    const texts = batch.map((c) => c.content);
    const embeddings = await generateEmbeddings(texts);

    // Insert embeddings
    for (let j = 0; j < batch.length; j++) {
      const embeddingStr = `[${embeddings[j].join(",")}]`;
      await client.query(
        `INSERT INTO document_embeddings (document_id, embedding)
         VALUES ($1, $2::vector)`,
        [documentIds[j], embeddingStr]
      );
    }

    console.log("done");

    // Small delay to avoid rate limiting
    if (i + BATCH_SIZE < allChunks.length) {
      await new Promise((r) => setTimeout(r, 200));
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
