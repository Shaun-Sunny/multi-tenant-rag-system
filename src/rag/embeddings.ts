import axios from "axios";

interface OllamaEmbeddingResponse {
  embedding: number[];
}

function getOllamaBaseUrl(): string {
  return process.env.OLLAMA_BASE_URL ?? "http://localhost:11434";
}

function getEmbeddingModel(): string {
  return process.env.OLLAMA_EMBED_MODEL ?? "nomic-embed-text";
}

function getOllamaTimeoutMs(): number {
  const rawValue = process.env.OLLAMA_TIMEOUT_MS;
  const parsed = rawValue ? Number(rawValue) : Number.NaN;

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 120000;
  }

  return parsed;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const baseUrl = getOllamaBaseUrl();
  const model = getEmbeddingModel();
  const timeoutMs = getOllamaTimeoutMs();

  const response = await axios.post<OllamaEmbeddingResponse>(
    `${baseUrl}/api/embeddings`,
    {
      model,
      prompt: text
    },
    {
      timeout: timeoutMs
    }
  );

  if (!response.data || !Array.isArray(response.data.embedding)) {
    throw new Error("Ollama embedding response missing embedding");
  }

  return response.data.embedding;
}
