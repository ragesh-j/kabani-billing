import express from "express";
import helmet from "helmet";
import { env } from "./config/env";
import { connectDb } from "./config/db";
import { apiRouter } from "./routes";
import { requireGateway } from "./middleware/require-gateway";
import { errorHandler } from "./middleware/error-handler";
import { fail } from "./utils/api-response";

async function main() {
  await connectDb();

  const app = express();
  app.use(helmet(), express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ success: true, data: { service: "billing-service" } });
  });

  app.use("/api", requireGateway, apiRouter);
  app.use((_req, res) => fail(res, 404, "Route not found"));
  app.use(errorHandler);

  app.listen(env.BILLING_PORT, () => console.log(`billing-service on :${env.BILLING_PORT}`));
}

main().catch((err) => {
  console.error("billing-service failed to start", err);
  process.exit(1);
});