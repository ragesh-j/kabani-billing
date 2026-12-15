import { RequestHandler } from "express";
import { timingSafeEqual } from "crypto";
import { env } from "../config/env";
import { fail } from "../utils/api-response";

export const requireGateway: RequestHandler = (req, res, next) => {
  const key = req.headers["x-internal-key"];
  const userId = req.headers["x-user-id"];

  const expected = Buffer.from(env.INTERNAL_API_KEY);
  const given = Buffer.from(typeof key === "string" ? key : "");
  const validKey = given.length === expected.length && timingSafeEqual(given, expected);

  if (!validKey || typeof userId !== "string" || !userId) {
    return fail(res, 401, "Unauthorized");
  }
  res.locals.userId = userId;
  next();
};