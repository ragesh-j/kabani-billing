import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

const schema = z.object({
  AUTH_PORT: z.coerce.number().default(4001),
  MONGO_URI: z.string().min(1),
  AUTH_MONGO_DB: z.string().default("kabani_auth"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 chars"),
  JWT_EXPIRES_IN: z.string().default("1d"),
  SEED_EMAIL: z.email().default("admin@kabani.test"),
  SEED_PASSWORD: z.string().min(8).default("Admin@12345"),
});

export const env = schema.parse(process.env);