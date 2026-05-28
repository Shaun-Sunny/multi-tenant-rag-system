# Multi-tenant RAG System

A multi-tenant Retrieval-Augmented Generation (RAG) API using Node.js, PostgreSQL + pgvector, and Ollama.

## Stack

- Node.js + TypeScript + Express
- PostgreSQL 16 with pgvector
- Ollama for embeddings and LLM

## Setup

1. Install dependencies:

```
npm install
```

2. Copy [.env.example](.env.example) to `.env` and update values as needed.
3. Start PostgreSQL with pgvector:

```
docker compose up -d
```

4. Start Ollama and pull models:

```
ollama serve
```

In another terminal:

```
ollama pull llama3.1
ollama pull nomic-embed-text
```

5. Run the API:

```
npm run dev
```

The server runs migrations at startup. Ensure `DATABASE_URL` in `.env` matches your database settings.

## Environment Variables

- `DATABASE_URL` (example: `postgresql://postgres:password@localhost:5432/ragdb`)
- `OLLAMA_BASE_URL` (example: `http://localhost:11434`)
- `OLLAMA_LLM_MODEL` (default: `llama3.1`)
- `OLLAMA_EMBED_MODEL` (default: `nomic-embed-text`)
- `PORT` (default: `3000`)

## API

Base URL: `http://localhost:3000`

Response formats:
- Success: `{ "data": ... }`
- Error: `{ "error": "...", "details": "..." }`

### 1) Create tenant

`POST /tenant`

```
curl -X POST http://localhost:3000/tenant \
  -H "Content-Type: application/json" \
  -d '{"name":"Acme"}'
```

### 2) Get tenant

`GET /tenant/:id`

```
curl http://localhost:3000/tenant/<tenantId>
```

### 3) Upload and process document

`POST /tenant/:tenantId/documents`

Upload a PDF or text file:

```
curl -X POST http://localhost:3000/tenant/<tenantId>/documents \
  -F "file=@/path/to/file.pdf"
```

Or send raw text:

```
curl -X POST http://localhost:3000/tenant/<tenantId>/documents \
  -H "Content-Type: application/json" \
  -d '{"filename":"notes.txt","content":"Your text here"}'
```

### 4) List documents

`GET /tenant/:tenantId/documents`

```
curl http://localhost:3000/tenant/<tenantId>/documents
```

### 5) Delete document

`DELETE /tenant/:tenantId/documents/:documentId`

```
curl -X DELETE http://localhost:3000/tenant/<tenantId>/documents/<documentId>
```

### 6) RAG query

`POST /tenant/:tenantId/query`

```
curl -X POST http://localhost:3000/tenant/<tenantId>/query \
  -H "Content-Type: application/json" \
  -d '{"query":"What does the document say about pricing?"}'
```

### 7) Health check

`GET /health`

```
curl http://localhost:3000/health
```

## Architecture

- Entry point: [src/index.ts](src/index.ts)
- Routing layer: [src/api/index.ts](src/api/index.ts)
- Business logic: [src/services/tenantService.ts](src/services/tenantService.ts), [src/services/documentService.ts](src/services/documentService.ts), [src/services/queryService.ts](src/services/queryService.ts)
- RAG pipeline: [src/rag/index.ts](src/rag/index.ts)
- Guardrails: [src/middleware/guardrails.ts](src/middleware/guardrails.ts)
- Database and migrations: [src/models/db.ts](src/models/db.ts), [src/models/migrations.ts](src/models/migrations.ts)

Flow summary:
1. Request hits Express routes.
2. Services write/read PostgreSQL and pgvector.
3. Documents are chunked (500 token chunks with 50 token overlap) and embedded via Ollama.
4. Queries embed the question, retrieve top chunks via cosine similarity, and generate an answer using context.

## Guardrails

Implemented in [src/middleware/guardrails.ts](src/middleware/guardrails.ts):

1. Prompt injection detection blocks queries containing known phrases.
2. Cross-tenant isolation is enforced by always filtering on `tenant_id`.
3. Out-of-scope detection returns a safe response when max similarity is below 0.3.
4. Low-confidence fallback returns a safe response when no chunks are retrieved.
