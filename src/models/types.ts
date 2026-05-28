export interface Tenant {
  id: string;
  name: string;
  createdAt: Date;
}

export interface Document {
  id: string;
  tenantId: string;
  filename: string;
  content: string;
  createdAt: Date;
}

export interface DocumentChunk {
  id: string;
  documentId: string;
  tenantId: string;
  content: string;
  embedding: number[];
  chunkIndex: number;
  createdAt: Date;
}
