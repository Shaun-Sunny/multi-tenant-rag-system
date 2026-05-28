import { Router, Request, Response } from "express";
import { sendSuccess } from "./response";

export const healthRouter = Router();

healthRouter.get(
  "/health",
  (_req: Request, res: Response): void => {
    sendSuccess(res, 200, { status: "ok" });
  }
);
