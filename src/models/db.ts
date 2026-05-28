import { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import pgvector from "pgvector/pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

export const pool = new Pool({ connectionString });

pool.on("connect", (client) => {
  pgvector.registerType(client).catch((err: Error) => {
    console.error("Failed to register pgvector type", err);
  });
});

pool.on("error", (err: Error) => {
  console.error("Unexpected PostgreSQL error", err);
});

export async function getClient(): Promise<PoolClient> {
  return pool.connect();
}

export async function query<T extends QueryResultRow>(
  text: string,
  params: readonly unknown[] = []
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}

export async function closePool(): Promise<void> {
  await pool.end();
}
