import { RequestHandler } from "express";
import { z } from "zod";
import { fail } from "../utils/api-response";

export const validate =
  (schema: z.ZodType): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return fail(res, 400, "Validation failed", z.flattenError(result.error).fieldErrors);
    }
    req.body = result.data;
    next();
  };