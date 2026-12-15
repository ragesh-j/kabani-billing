import { RequestHandler } from "express";
import { z, ZodType } from "zod";
import { fail } from "../utils/api-response";

export const validate =
  (schema: ZodType): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return fail(res, 400, "Validation failed", z.flattenError(result.error).fieldErrors);
    }
    req.body = result.data;
    next();
  };

export const validateIdParam = (_req: unknown, res: any, next: () => void, id: string) => {
  if (!/^[a-f\d]{24}$/i.test(id)) return fail(res, 404, "Not found");
  next();
};