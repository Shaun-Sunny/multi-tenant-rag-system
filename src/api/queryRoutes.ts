import { Router, Request, Response } from "express";
import { z } from "zod";
import { runTenantQuery } from "../services/queryService";
import { sendError, sendSuccess } from "./response";
import { promptInjectionGuard, tenantScopeGuard } from "../middleware/guardrails";
import { RetrievedChunk } from "../rag";

interface SourceChunkResponse {
  id: string;
  documentId: string;
  tenantId: string;
  content: string;
  chunkIndex: number;
  similarity: number;
  createdAt: string;
}

interface QueryResponse {
  answer: string;
  sources: SourceChunkResponse[];
}

const querySchema = z.object({
  query: z.string().min(1)
});

function mapSource(chunk: RetrievedChunk): SourceChunkResponse {
  return {
    id: chunk.id,
    documentId: chunk.documentId,
    tenantId: chunk.tenantId,
    content: chunk.content,
    chunkIndex: chunk.chunkIndex,
    similarity: chunk.similarity,
    createdAt: chunk.createdAt.toISOString()
  };
}

export const queryRouter = Router();

queryRouter.post(
  "/tenant/:tenantId/query",
  tenantScopeGuard,
  promptInjectionGuard,
  async (req: Request, res: Response): Promise<void> => {
    const parsed = querySchema.safeParse(req.body);

    if (!parsed.success) {
      sendError(res, 400, "Invalid request body", parsed.error.message);
      return;
    }

    try {
      const result = await runTenantQuery(res.locals.tenantId, parsed.data.query);
      const response: QueryResponse = {
        answer: result.answer,
        sources: result.sources.map(mapSource)
      };
      sendSuccess(res, 200, response);
    } catch (err) {
      const details = err instanceof Error ? err.message : "Unknown error";
      sendError(res, 500, "Failed to run query", details);
    }
  }
);
