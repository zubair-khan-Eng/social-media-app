import type { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { AppError } from "../utils/AppError.js";

export function errorMiddleware(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ message: "File is too large. Maximum size is 10MB." });
      return;
    }
    res.status(400).json({ message: err.message });
    return;
  }

  if (err instanceof Error && err.message === "Only image files are allowed") {
    res.status(400).json({ message: err.message });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      message: err.message,
      code: err.code,
      details: err.details,
    });
    return;
  }

  if (err instanceof Error) {
    console.error(err);
    res.status(500).json({
      message:
        process.env.NODE_ENV === "production"
          ? "Something went wrong. Please try again."
          : err.message,
    });
    return;
  }

  res.status(500).json({ message: "Something went wrong." });
}
