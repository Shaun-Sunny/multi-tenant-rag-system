import { Router, Request, Response } from "express";
import multer from "multer";
import pdfParse from "pdf-parse";
import { z } from "zod";
import { createDocumentWithChunks, deleteDocument, listDocuments } from "../services/documentService";
import { sendError, sendSuccess } from "./response";
import { tenantScopeGuard } from "../middleware/guardrails";

interface DocumentResponse {
  id: string;
  tenantId: string;
  filename: string;
  createdAt: string;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 }
});

const bodySchema = z.object({
  content: z.string().min(1).optional(),
  filename: z.string().min(1).optional()
});

const documentParamsSchema = z.object({
  tenantId: z.string().uuid(),
  documentId: z.string().uuid().optional()
});

function mapDocumentResponse(doc: {
  id: string;
  tenantId: string;
  filename: string;
  createdAt: Date;
}): DocumentResponse {
  return {
    id: doc.id,
    tenantId: doc.tenantId,
    filename: doc.filename,
    createdAt: doc.createdAt.toISOString()
  };
}

function isPdfFile(file: Express.Multer.File): boolean {
  const name = file.originalname.toLowerCase();
  return file.mimetype === "application/pdf" || name.endsWith(".pdf");
}

function isTextFile(file: Express.Multer.File): boolean {
  const name = file.originalname.toLowerCase();
  return file.mimetype.startsWith("text/") || name.endsWith(".txt");
}

async function extractDocumentFromFile(
  file: Express.Multer.File
): Promise<{ filename: string; content: string }> {
  if (isPdfFile(file)) {
    const parsed = await pdfParse(file.buffer);
    return { filename: file.originalname, content: parsed.text };
  }

  if (isTextFile(file)) {
    return {
      filename: file.originalname,
      content: file.buffer.toString("utf-8")
    };
  }

  throw new Error("Unsupported file type");
}

export const documentRouter = Router();

documentRouter.post(
  "/tenant/:tenantId/documents",
  tenantScopeGuard,
  upload.single("file"),
  async (req: Request, res: Response): Promise<void> => {
    const parsedBody = bodySchema.safeParse(req.body);

    if (!parsedBody.success) {
      sendError(res, 400, "Invalid request body", parsedBody.error.message);
      return;
    }

    const file = req.file;

    try {
      let filename: string | undefined;
      let content: string | undefined;

      if (file) {
        const extracted = await extractDocumentFromFile(file);
        filename = extracted.filename;
        content = extracted.content;
      } else {
        filename = parsedBody.data.filename;
        content = parsedBody.data.content;
      }

      if (!filename || !content) {
        sendError(res, 400, "Document content and filename are required");
        return;
      }

      const result = await createDocumentWithChunks(
        res.locals.tenantId,
        filename,
        content
      );

      sendSuccess(res, 201, {
        document: mapDocumentResponse(result.document),
        chunkCount: result.chunkCount
      });
    } catch (err) {
      const details = err instanceof Error ? err.message : "Unknown error";
      const status = details === "Unsupported file type" ? 400 : 500;
      sendError(res, status, "Failed to process document", details);
    }
  }
);

documentRouter.get(
  "/tenant/:tenantId/documents",
  tenantScopeGuard,
  async (req: Request, res: Response): Promise<void> => {
    const parsedParams = documentParamsSchema.safeParse(req.params);

    if (!parsedParams.success) {
      sendError(res, 400, "Invalid tenant id", parsedParams.error.message);
      return;
    }

    try {
      const documents = await listDocuments(res.locals.tenantId);
      sendSuccess(res, 200, {
        documents: documents.map(mapDocumentResponse)
      });
    } catch (err) {
      const details = err instanceof Error ? err.message : "Unknown error";
      sendError(res, 500, "Failed to list documents", details);
    }
  }
);

documentRouter.delete(
  "/tenant/:tenantId/documents/:documentId",
  tenantScopeGuard,
  async (req: Request, res: Response): Promise<void> => {
    const parsedParams = documentParamsSchema.safeParse(req.params);

    if (!parsedParams.success || !parsedParams.data.documentId) {
      sendError(res, 400, "Invalid request params", parsedParams.error.message);
      return;
    }

    try {
      const deleted = await deleteDocument(
        res.locals.tenantId,
        parsedParams.data.documentId
      );

      if (!deleted) {
        sendError(res, 404, "Document not found");
        return;
      }

      sendSuccess(res, 200, { deleted: true });
    } catch (err) {
      const details = err instanceof Error ? err.message : "Unknown error";
      sendError(res, 500, "Failed to delete document", details);
    }
  }
);
