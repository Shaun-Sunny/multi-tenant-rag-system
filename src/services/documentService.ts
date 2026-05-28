import { v4 as uuidv4 } from "uuid";
import { chunkDocument, generateEmbedding } from "../rag";
import { getClient, query } from "../models/db";

const EXPECTED_EMBEDDING_DIM = 768;

interface DocumentRow {
  id: string;
  tenant_id: string;
  filename: string;
  content: string;
  created_at: string | Date;
}

interface DocumentSummaryRow {
  id: string;
  tenant_id: string;
  filename: string;
  created_at: string | Date;
}

export interface DocumentRecord {
  id: string;
  tenantId: string;
  filename: string;
  content: string;
  createdAt: Date;
}

export interface DocumentSummary {
  id: string;
  tenantId: string;
  filename: string;
  createdAt: Date;
}

export interface DocumentInsertResult {
  document: DocumentRecord;
  chunkCount: number;
}

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

function mapDocumentRow(row: DocumentRow): DocumentRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    filename: row.filename,
    content: row.content,
    createdAt: toDate(row.created_at)
  };
}

function mapSummaryRow(row: DocumentSummaryRow): DocumentSummary {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    filename: row.filename,
    createdAt: toDate(row.created_at)
  };
}

function vectorToSql(embedding: number[]): string {
  if (embedding.length !== EXPECTED_EMBEDDING_DIM) {
    throw new Error("Embedding vector has invalid length");
  }

  const values = embedding.map((value) => {
    if (!Number.isFinite(value)) {
      throw new Error("Embedding contains non-finite values");
    }
    return value;
  });

  return `[${values.join(",")}]`;
}

export async function createDocumentWithChunks(
  tenantId: string,
  filename: string,
  content: string
): Promise<DocumentInsertResult> {
  const trimmedContent = content.trim();

  if (!trimmedContent) {
    throw new Error("Document content is empty");
  }

  const chunks = chunkDocument(trimmedContent);

  if (chunks.length === 0) {
    throw new Error("Document content is empty");
  }

  const embeddings: number[][] = [];

  for (const chunk of chunks) {
    const embedding = await generateEmbedding(chunk.content);
    embeddings.push(embedding);
  }

  const documentId = uuidv4();
  const client = await getClient();

  try {
    await client.query("BEGIN");

    const documentResult = await client.query<DocumentRow>(
      "INSERT INTO documents (id, tenant_id, filename, content) VALUES ($1, $2, $3, $4) RETURNING id, tenant_id, filename, content, created_at",
      [documentId, tenantId, filename, trimmedContent]
    );

    for (let index = 0; index < chunks.length; index += 1) {
      const chunk = chunks[index];
      const embeddingSql = vectorToSql(embeddings[index]);

      await client.query(
        "INSERT INTO document_chunks (id, document_id, tenant_id, content, embedding, chunk_index) VALUES ($1, $2, $3, $4, $5::vector, $6)",
        [uuidv4(), documentId, tenantId, chunk.content, embeddingSql, chunk.chunkIndex]
      );
    }

    await client.query("COMMIT");

    return {
      document: mapDocumentRow(documentResult.rows[0]),
      chunkCount: chunks.length
    };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function listDocuments(
  tenantId: string
): Promise<DocumentSummary[]> {
  const result = await query<DocumentSummaryRow>(
    "SELECT id, tenant_id, filename, created_at FROM documents WHERE tenant_id = $1 ORDER BY created_at DESC",
    [tenantId]
  );

  return result.rows.map(mapSummaryRow);
}

export async function deleteDocument(
  tenantId: string,
  documentId: string
): Promise<boolean> {
  const result = await query(
    "DELETE FROM documents WHERE id = $1 AND tenant_id = $2",
    [documentId, tenantId]
  );

  return result.rowCount > 0;
}
