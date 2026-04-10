export interface Chunk {
  content: string;
  sourceFile: string;
  chunkIndex: number;
  metadata: {
    skill?: string;
    heading?: string;
    type: "markdown" | "json";
  };
}

const MIN_CHUNK_LENGTH = 100;
const MAX_CHUNK_LENGTH = 2000;

function extractSkillFromPath(filePath: string): string | undefined {
  const skills = [
    "comptable",
    "controleur-fiscal",
    "commissaire-aux-comptes",
    "notaire",
    "syndic",
  ];
  for (const skill of skills) {
    if (filePath.includes(`/${skill}/`)) return skill;
  }
  return undefined;
}

export function chunkMarkdown(
  content: string,
  sourceFile: string
): Chunk[] {
  const skill = extractSkillFromPath(sourceFile);
  const chunks: Chunk[] = [];

  // Split by ## headings (level 2)
  const sections = content.split(/^##\s+/m);

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i].trim();
    if (!section || section.length < MIN_CHUNK_LENGTH) continue;

    // Extract heading from first line
    const lines = section.split("\n");
    const heading = lines[0].trim().replace(/^#+\s*/, "");
    const body = lines.slice(1).join("\n").trim();

    const text = `## ${heading}\n\n${body}`;

    // If section is too large, split by ### subheadings
    if (text.length > MAX_CHUNK_LENGTH) {
      const subsections = text.split(/^###\s+/m);
      for (let j = 0; j < subsections.length; j++) {
        const sub = subsections[j].trim();
        if (!sub || sub.length < MIN_CHUNK_LENGTH) continue;

        chunks.push({
          content:
            sub.length > MAX_CHUNK_LENGTH
              ? sub.slice(0, MAX_CHUNK_LENGTH)
              : sub,
          sourceFile,
          chunkIndex: chunks.length,
          metadata: { skill, heading, type: "markdown" },
        });
      }
    } else {
      chunks.push({
        content: text,
        sourceFile,
        chunkIndex: chunks.length,
        metadata: { skill, heading, type: "markdown" },
      });
    }
  }

  // If no ## sections found, chunk the whole document
  if (chunks.length === 0 && content.length >= MIN_CHUNK_LENGTH) {
    chunks.push({
      content: content.slice(0, MAX_CHUNK_LENGTH),
      sourceFile,
      chunkIndex: 0,
      metadata: { skill, type: "markdown" },
    });
  }

  return chunks;
}

export function chunkJson(
  content: string,
  sourceFile: string
): Chunk[] {
  const skill = extractSkillFromPath(sourceFile);
  const chunks: Chunk[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return [];
  }

  // Convert JSON to readable markdown-like text
  if (Array.isArray(parsed)) {
    // Chunk array entries in groups of 10
    const chunkSize = 10;
    for (let i = 0; i < parsed.length; i += chunkSize) {
      const slice = parsed.slice(i, i + chunkSize);
      const text = JSON.stringify(slice, null, 2);
      if (text.length < MIN_CHUNK_LENGTH) continue;

      chunks.push({
        content: text.slice(0, MAX_CHUNK_LENGTH),
        sourceFile,
        chunkIndex: chunks.length,
        metadata: { skill, type: "json" },
      });
    }
  } else if (typeof parsed === "object" && parsed !== null) {
    // Chunk object by top-level keys
    for (const [key, value] of Object.entries(parsed)) {
      const text = `${key}:\n${JSON.stringify(value, null, 2)}`;
      if (text.length < MIN_CHUNK_LENGTH) continue;

      chunks.push({
        content: text.slice(0, MAX_CHUNK_LENGTH),
        sourceFile,
        chunkIndex: chunks.length,
        metadata: { skill, heading: key, type: "json" },
      });
    }
  }

  return chunks;
}
