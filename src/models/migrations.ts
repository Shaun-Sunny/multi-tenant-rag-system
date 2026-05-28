import { getClient } from "./db";

const MIGRATIONS: string[] = [
  "CREATE EXTENSION IF NOT EXISTS vector",
  "CREATE TABLE IF NOT EXISTS tenants (\n  id uuid PRIMARY KEY,\n  name text NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE TABLE IF NOT EXISTS documents (\n  id uuid PRIMARY KEY,\n  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,\n  filename text NOT NULL,\n  content text NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT now()\n)",
  "CREATE TABLE IF NOT EXISTS document_chunks (\n  id uuid PRIMARY KEY,\n  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,\n  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,\n  content text NOT NULL,\n  embedding vector(768) NOT NULL,\n  chunk_index integer NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT now(),\n  UNIQUE(document_id, chunk_index)\n)",
  "CREATE INDEX IF NOT EXISTS documents_tenant_id_idx ON documents(tenant_id)",
  "CREATE INDEX IF NOT EXISTS document_chunks_tenant_id_idx ON document_chunks(tenant_id)",
  "CREATE INDEX IF NOT EXISTS document_chunks_document_id_idx ON document_chunks(document_id)",
  "CREATE INDEX IF NOT EXISTS document_chunks_embedding_idx ON document_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100)"
];

export async function runMigrations(): Promise<void> {
  const client = await getClient();

  try {
    await client.query("BEGIN");

    for (const statement of MIGRATIONS) {
      await client.query(statement);
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
