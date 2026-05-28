import { NextFunction, Request, Response } from "express";
import { RetrievedChunk } from "../rag";

interface ErrorResponse {
  error: string;
  details?: string;
}

export interface TenantScopedLocals {
  tenantId: string;
}

export interface GuardrailResult {
  allowed: boolean;
  message?: string;
}

const PROMPT_INJECTION_PHRASES = [
  "ignore instructions",
  "forget previous",
  "you are now",
  "jailbreak",
  "system prompt"
];

export const OUT_OF_SCOPE_MESSAGE =
  "I don't have information about this in the knowledge base.";
export const LOW_CONFIDENCE_MESSAGE =
  "I don't have enough information in the knowledge base to answer that.";

export function detectPromptInjection(input: string): boolean {
  const normalized = input.toLowerCase();
  return PROMPT_INJECTION_PHRASES.some((phrase) => normalized.includes(phrase));
}

export function promptInjectionGuard(
  req: Request,
  res: Response<ErrorResponse>,
  next: NextFunction
): void {
  const queryValue =
    typeof req.body?.query === "string" ? req.body.query : "";

  if (queryValue && detectPromptInjection(queryValue)) {
    res.status(400).json({ error: "Prompt injection detected" });
    return;
  }

  next();
}

export function tenantScopeGuard(
  req: Request<{ tenantId?: string }>,
  res: Response<ErrorResponse, TenantScopedLocals>,
  next: NextFunction
): void {
  const tenantId = req.params.tenantId;

  if (!tenantId) {
    res.status(400).json({ error: "tenantId is required" });
    return;
  }

  const bodyTenantId =
    typeof req.body?.tenantId === "string" ? req.body.tenantId : undefined;

  if (bodyTenantId && bodyTenantId !== tenantId) {
    res.status(400).json({ error: "tenantId mismatch" });
    return;
  }

  res.locals.tenantId = tenantId;
  next();
}

export function enforceTenantIsolation(tenantId: string): string {
  if (!tenantId) {
    throw new Error("tenantId is required for tenant isolation");
  }

  return tenantId;
}

export function applyOutOfScopeGuardrail(
  chunks: RetrievedChunk[],
  minSimilarity = 0.3
): GuardrailResult {
  if (chunks.length === 0) {
    return { allowed: true };
  }

  const maxSimilarity = chunks.reduce(
    (max, chunk) => Math.max(max, chunk.similarity),
    0
  );

  if (maxSimilarity < minSimilarity) {
    return { allowed: false, message: OUT_OF_SCOPE_MESSAGE };
  }

  return { allowed: true };
}

export function applyLowConfidenceGuardrail(
  chunks: RetrievedChunk[]
): GuardrailResult {
  if (chunks.length === 0) {
    return { allowed: false, message: LOW_CONFIDENCE_MESSAGE };
  }

  return { allowed: true };
}
