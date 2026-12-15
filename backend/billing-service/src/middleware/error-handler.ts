import { ErrorRequestHandler } from "express";
import { fail } from "../utils/api-response";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err?.code === 11000) {
    return fail(res, 409, "A record with these details already exists");
  }
  if (err?.type === "entity.parse.failed") {
    return fail(res, 400, "Invalid JSON body");
  }
  console.error(err);
  fail(res, 500, "Internal server error");
};