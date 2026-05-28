import { Response } from "express";

export interface ApiSuccessResponse<T> {
  data: T;
}

export interface ApiErrorResponse {
  error: string;
  details?: string;
}

export function sendSuccess<T>(res: Response, status: number, data: T): void {
  const payload: ApiSuccessResponse<T> = { data };
  res.status(status).json(payload);
}

export function sendError(
  res: Response,
  status: number,
  error: string,
  details?: string
): void {
  const payload: ApiErrorResponse = details ? { error, details } : { error };
  res.status(status).json(payload);
}
