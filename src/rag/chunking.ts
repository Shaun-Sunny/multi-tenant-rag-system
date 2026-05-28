import { ChunkedText } from "./types";

const DEFAULT_CHUNK_SIZE = 500;
const DEFAULT_OVERLAP = 50;

function tokenize(text: string): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) {
    return [];
  }
  return normalized.split(" ");
}

export function chunkDocument(
  text: string,
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_OVERLAP
): ChunkedText[] {
  const tokens = tokenize(text);
  if (tokens.length === 0) {
    return [];
  }

  const safeChunkSize = Math.max(1, chunkSize);
  const safeOverlap = Math.min(Math.max(0, overlap), safeChunkSize - 1);
  const step = Math.max(1, safeChunkSize - safeOverlap);

  const chunks: ChunkedText[] = [];
  let chunkIndex = 0;

  for (let start = 0; start < tokens.length; start += step) {
    const end = Math.min(start + safeChunkSize, tokens.length);
    const content = tokens.slice(start, end).join(" ").trim();

    if (content.length > 0) {
      chunks.push({ content, chunkIndex });
      chunkIndex += 1;
    }
  }

  return chunks;
}
