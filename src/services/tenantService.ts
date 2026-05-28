import { v4 as uuidv4 } from "uuid";
import { query } from "../models/db";

interface TenantRow {
  id: string;
  name: string;
  created_at: string | Date;
}

export interface TenantRecord {
  id: string;
  name: string;
  createdAt: Date;
}

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

function mapTenantRow(row: TenantRow): TenantRecord {
  return {
    id: row.id,
    name: row.name,
    createdAt: toDate(row.created_at)
  };
}

export async function createTenant(name: string): Promise<TenantRecord> {
  const id = uuidv4();
  const result = await query<TenantRow>(
    "INSERT INTO tenants (id, name) VALUES ($1, $2) RETURNING id, name, created_at",
    [id, name]
  );

  return mapTenantRow(result.rows[0]);
}

export async function getTenantById(id: string): Promise<TenantRecord | null> {
  const result = await query<TenantRow>(
    "SELECT id, name, created_at FROM tenants WHERE id = $1",
    [id]
  );

  if (result.rowCount === 0) {
    return null;
  }

  return mapTenantRow(result.rows[0]);
}
