import { RagAnswer, generateAnswer, generateEmbedding, retrieveRelevantChunks } from "../rag";
import {
  applyLowConfidenceGuardrail,
  applyOutOfScopeGuardrail
} from "../middleware/guardrails";

const DEFAULT_LIMIT = 5;
const DEFAULT_MIN_SIMILARITY = 0.3;

export async function runTenantQuery(
  tenantId: string,
  question: string
): Promise<RagAnswer> {
  const embedding = await generateEmbedding(question);
  const chunks = await retrieveRelevantChunks(
    tenantId,
    embedding,
    DEFAULT_LIMIT,
    DEFAULT_MIN_SIMILARITY
  );

  const lowConfidence = applyLowConfidenceGuardrail(chunks);

  if (!lowConfidence.allowed) {
    return {
      answer: lowConfidence.message ?? "",
      sources: []
    };
  }

  const outOfScope = applyOutOfScopeGuardrail(chunks, DEFAULT_MIN_SIMILARITY);

  if (!outOfScope.allowed) {
    return {
      answer: outOfScope.message ?? "",
      sources: []
    };
  }

  return generateAnswer(chunks, question);
}
