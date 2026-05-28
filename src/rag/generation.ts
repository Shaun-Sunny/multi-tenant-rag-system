import axios from "axios";
import { RagAnswer, RetrievedChunk } from "./types";

interface OllamaChatResponse {
  message?: {
    content?: string;
  };
  response?: string;
}

function getOllamaBaseUrl(): string {
  return process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
}

function getLlmModel(): string {
  return process.env.OLLAMA_LLM_MODEL ?? "llama3.1";
}

function getOllamaTimeoutMs(): number {
  const rawValue = process.env.OLLAMA_TIMEOUT_MS;
  const parsed = rawValue ? Number(rawValue) : Number.NaN;

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 120000;
  }

  return parsed;
}

function buildContext(chunks: RetrievedChunk[]): string {
  if (chunks.length === 0) {
    return "";
  }

  return chunks
    .map(
      (chunk, index) =>
        `Source ${index + 1} (doc ${chunk.documentId}, chunk ${chunk.chunkIndex}):\n${chunk.content}`
    )
    .join("\n\n");
}

export async function generateAnswer(
  chunks: RetrievedChunk[],
  question: string
): Promise<RagAnswer> {
  const baseUrl = getOllamaBaseUrl();
  const model = getLlmModel();
  const context = buildContext(chunks);
  const timeoutMs = getOllamaTimeoutMs();

  const response = await axios.post<OllamaChatResponse>(
    `${baseUrl}/api/chat`,
    {
      model,
      stream: false,
      messages: [
        {
          role: "system",
          content:
            "You are a helpful assistant. Answer only using the provided context. If the answer is not in the context, say you do not have that information in the knowledge base."
        },
        {
          role: "user",
          content: `Context:\n${context}\n\nQuestion: ${question}`
        }
      ]
    },
    {
      timeout: timeoutMs
    }
  );

  const content = response.data?.message?.content ?? response.data?.response ?? "";

  if (!content) {
    throw new Error("Ollama response missing content");
  }

  return {
    answer: content.trim(),
    sources: chunks
  };
}
