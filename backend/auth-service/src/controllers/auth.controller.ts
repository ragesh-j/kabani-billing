import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { UserModel } from "../models/user.model";
import { env } from "../config/env";
import { ok, fail } from "../utils/api-response";

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.email(),
  password: z.string().min(8).max(72),
});

const signToken = (id: string, email: string) =>
  jwt.sign({ sub: id, email }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });

export async function register(req: Request, res: Response) {
  const { name, email, password } = req.body;
  if (await UserModel.exists({ email })) {
    return fail(res, 409, "Email already registered");
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await UserModel.create({ name, email, passwordHash });
  const token = signToken(user.id, user.email);
  return ok(res, { token, user: { id: user.id, name: user.name, email: user.email } }, 201);
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const user = await UserModel.findOne({ email }).select("+passwordHash");
  const valid = user && (await bcrypt.compare(password, user.passwordHash));
  if (!user || !valid) {
    return fail(res, 401, "Invalid email or password");
  }
  const token = signToken(user.id, user.email);
  return ok(res, { token, user: { id: user.id, name: user.name, email: user.email } });
}

export async function me(req: Request, res: Response) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return fail(res, 401, "Missing token");
  try {
    const payload = jwt.verify(header.slice(7), env.JWT_SECRET) as jwt.JwtPayload;
    const user = await UserModel.findById(payload.sub);
    if (!user) return fail(res, 401, "User not found");
    return ok(res, { id: user.id, name: user.name, email: user.email });
  } catch {
    return fail(res, 401, "Invalid or expired token");
  }
}