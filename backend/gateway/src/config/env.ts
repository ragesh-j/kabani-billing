import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

const schema = z.object({
  GATEWAY_PORT: z.coerce.number().default(4000),
  JWT_SECRET: z.string().min(16),
  AUTH_SERVICE_URL: z.url().default("http://localhost:4001"),
  BILLING_SERVICE_URL: z.url().default("http://localhost:4002"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  INTERNAL_API_KEY: z.string().min(16),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
});

export const env = schema.parse(process.env);