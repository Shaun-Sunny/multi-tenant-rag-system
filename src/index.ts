import "dotenv/config";
import express, { NextFunction, Request, Response } from "express";
import { apiRouter } from "./api";
import { sendError } from "./api/response";
import { runMigrations } from "./models/migrations";

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(apiRouter);

app.use((_req: Request, res: Response) => {
  sendError(res, 404, "Route not found");
});

app.use(
  (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    const details = err instanceof Error ? err.message : "Unknown error";
    sendError(res, 500, "Unexpected server error", details);
  }
);

async function start(): Promise<void> {
  await runMigrations();

  app.listen(port, () => {
    console.log(`RAG server listening on port ${port}`);
  });
}

start().catch((err: unknown) => {
  const details = err instanceof Error ? err.message : "Unknown error";
  console.error("Failed to start server", details);
  process.exit(1);
});
