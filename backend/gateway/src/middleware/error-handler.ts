import { ErrorRequestHandler } from "express";
import { fail } from "../utils/api-response";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  fail(res, 500, "Internal server error");
};