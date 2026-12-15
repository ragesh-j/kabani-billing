import { Response } from "express";

export const fail = (res: Response, status: number, message: string, details?: unknown) =>
  res.status(status).json({ success: false, error: { message, details } });