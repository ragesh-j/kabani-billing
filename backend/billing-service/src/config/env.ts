import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

const schema = z.object({
  BILLING_PORT: z.coerce.number().default(4002),
  MONGO_URI: z.string().min(1),
  BILLING_MONGO_DB: z.string().default("kabani_billing"),
  INTERNAL_API_KEY: z.string().min(16),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
  NOTIFICATIONS_MONGO_DB: z.string().default("kabani_notifications"),
});

export const env = schema.parse(process.env);