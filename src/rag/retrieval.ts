import { query } from "../models/db";
import { RetrievedChunk } from "./types";

interface RetrievedChunkRow {
  id: string;
  document_id: string;
  tenant_id: string;
  content: string;
  chunk_index: number;
  created_at: string | Date;
  similarity: number;
}

function vectorToSql(embedding: number[]): string {
  if (embedding.length === 0) {
    throw new Error("Embedding vector is empty");
  }

  const values = embedding.map((value) => {
    if (!Number.isFinite(value)) {
      throw new Error("Embedding contains non-finite values");
    }
    return value;
  });

  return `[${values.join(",")}]`;
}

export async function retrieveRelevantChunks(
  tenantId: string,
  queryEmbedding: number[],
  limit = 5,
  minSimilarity = 0.3
): Promise<RetrievedChunk[]> {
  const embeddingSql = vectorToSql(queryEmbedding);

  const result = await query<RetrievedChunkRow>(
    "SELECT id, document_id, tenant_id, content, chunk_index, created_at, 1 - (embedding <=> $2::vector) AS similarity FROM document_chunks WHERE tenant_id = $1 AND 1 - (embedding <=> $2::vector) >= $4 ORDER BY embedding <=> $2::vector LIMIT $3",
    [tenantId, embeddingSql, limit, minSimilarity]
  );

  return result.rows.map((row) => ({
    id: row.id,
    documentId: row.document_id,
    tenantId: row.tenant_id,
    content: row.content,
    chunkIndex: row.chunk_index,
    createdAt: row.created_at instanceof Date ? row.created_at : new Date(row.created_at),
    similarity: Number(row.similarity)
  }));
}
