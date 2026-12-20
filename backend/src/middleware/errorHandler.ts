import type { Request, Response, NextFunction } from "express";

interface AppError extends Error {
  statusCode?: number;
  status?: number;
  originalError?: unknown;
}

export const errorHandler = (
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  const statusCode =
    typeof err.statusCode === "number"
      ? err.statusCode
      : typeof err.status === "number"
        ? err.status
        : 500;

  // Only log full stack trace for real 500 server errors
  if (statusCode >= 500) {
    console.error(err);
  }

  const message =
    err.message ||
    (statusCode === 500 ? "Internal server error" : "Request failed");

  res.status(statusCode).json({
    success: false,
    message,
  });
};
