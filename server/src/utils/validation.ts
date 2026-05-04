import type { ZodTypeAny } from "zod";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "./AppError.js";

export function validateBody(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      next(
        new AppError("Validation failed", 422, "VALIDATION", result.error.flatten())
      );
      return;
    }
    req.body = result.data;
    next();
  };
}

export function validateQuery(schema: ZodTypeAny) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      next(
        new AppError("Validation failed", 422, "VALIDATION", result.error.flatten())
      );
      return;
    }
    req.query = result.data as typeof req.query;
    next();
  };
}
