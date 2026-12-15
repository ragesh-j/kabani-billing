import { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { fail } from "../utils/api-response";

export const authenticate: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return fail(res, 401, "Missing authentication token");
  }
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as jwt.JwtPayload;
    // Forward the verified identity to downstream services
    req.headers["x-user-id"] = String(payload.sub);
    req.headers["x-user-email"] = String(payload.email);
    next();
  } catch {
    return fail(res, 401, "Invalid or expired token");
  }
};