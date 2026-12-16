import path from "path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.resolve(__dirname, "../../../../.env") });

const schema = z.object({
  MONGO_URI: z.string().min(1),
  NOTIFICATIONS_MONGO_DB: z.string().default("kabani_notifications"),
  REDIS_URL: z.string().min(1).default("redis://localhost:6379"),
});

export const env = schema.parse(process.env);