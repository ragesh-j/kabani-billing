import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { connectDb } from "./config/db";
import { authRouter } from "./routes/auth.routes";
import { errorHandler } from "./middleware/error-handler";

async function main() {
  await connectDb();

  const app = express();
  app.use(helmet(), cors(), express.json());

  app.get("/health", (_req, res) => {
    res.json({ success: true, data: { service: "auth-service" } });
  });
  app.use("/auth", authRouter);
  app.use(errorHandler);

  app.listen(env.AUTH_PORT, () => console.log(`auth-service on :${env.AUTH_PORT}`));
}

main().catch((err) => {
  console.error("auth-service failed to start", err);
  process.exit(1);
});