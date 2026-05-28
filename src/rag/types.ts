export interface ChunkedText {
  content: string;
  chunkIndex: number;
}

export interface RetrievedChunk {
  id: string;
  documentId: string;
  tenantId: string;
  content: string;
  chunkIndex: number;
  createdAt: Date;
  similarity: number;
}

export interface RagAnswer {
  answer: string;
  sources: RetrievedChunk[];
}
