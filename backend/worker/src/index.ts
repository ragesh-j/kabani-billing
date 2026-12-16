import { Worker } from "bullmq";
import IORedis from "ioredis";
import mongoose from "mongoose";
import { env } from "./config/env";
import { connectDb } from "./config/db";
import { processInvoiceCreated, InvoiceCreatedJob } from "./processors/invoice-created.processor";

const NOTIFICATION_QUEUE = "notifications";

async function main() {
  await connectDb();

  // Workers require maxRetriesPerRequest: null
  const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

  const worker = new Worker<InvoiceCreatedJob>(
    NOTIFICATION_QUEUE,
    async (job) => {
      await job.log(`Attempt ${job.attemptsMade + 1} started`);
      return processInvoiceCreated(job.data);
    },
    { connection, concurrency: 5 }
  );

  worker.on("completed", (job) => {
    console.log(`[job ${job.id}] completed`);
  });

  worker.on("failed", (job, err) => {
    if (!job) return console.error("A job failed:", err.message);
    const attempts = job.opts.attempts ?? 1;
    const final = job.attemptsMade >= attempts;
    console.error(
      `[job ${job.id}] ${final ? "FAILED permanently" : "failed, will retry"} ` +
        `(attempt ${job.attemptsMade}/${attempts}): ${err.message}`
    );
  });

  worker.on("error", (err) => console.error("Worker error:", err.message));

  console.log(`worker listening on queue "${NOTIFICATION_QUEUE}"`);

  const shutdown = async () => {
    console.log("worker shutting down...");
    await worker.close();
    await mongoose.disconnect();
    connection.disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("worker failed to start", err);
  process.exit(1);
});