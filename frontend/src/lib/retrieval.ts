import { Pool } from "pg";
import { generateEmbedding } from "./embeddings";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export interface RetrievedChunk {
  content: string;
  sourceFile: string;
  skill?: string;
  heading?: string;
  similarity: number;
}

export async function retrieveRelevantChunks(
  query: string,
  topK = 8
): Promise<RetrievedChunk[]> {
  const queryEmbedding = await generateEmbedding(query);
  const embeddingStr = `[${queryEmbedding.join(",")}]`;

  const result = await pool.query(
    `
    SELECT
      d.content,
      d.source_file,
      d.metadata,
      1 - (de.embedding <=> $1::vector) AS similarity
    FROM document_embeddings de
    JOIN documents d ON d.id = de.document_id
    ORDER BY de.embedding <=> $1::vector
    LIMIT $2
    `,
    [embeddingStr, topK]
  );

  return result.rows.map((row) => ({
    content: row.content,
    sourceFile: row.source_file,
    skill: row.metadata?.skill,
    heading: row.metadata?.heading,
    similarity: row.similarity,
  }));
}

export function buildSystemPrompt(chunks: RetrievedChunk[]): string {
  const context = chunks
    .map(
      (chunk) =>
        `### ${chunk.skill ? `[${chunk.skill}] ` : ""}${chunk.heading || chunk.sourceFile}\n\n${chunk.content}`
    )
    .join("\n\n---\n\n");

  return `Tu es un expert en bureaucratie française, spécialisé en comptabilité, fiscalité, droit notarial, commissariat aux comptes et gestion de copropriété.

Tu réponds en français, avec précision et professionnalisme. Tu cites les sources légales et réglementaires pertinentes quand c'est utile.

Utilise les informations suivantes extraites de la base de connaissances pour répondre à la question de l'utilisateur :

---

${context}

---

Si tu ne trouves pas la réponse dans le contexte fourni, indique-le clairement et propose de contacter un professionnel qualifié pour les cas complexes.`;
}
