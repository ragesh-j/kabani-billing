import { Queue } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config/env";

// Must match the worker. We can move these into packages/shared later.
export const NOTIFICATION_QUEUE = "notifications";

export type InvoiceCreatedJob = {
  userId: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  total: number; // paise
};

// enableOfflineQueue: false makes "add" fail fast if Redis is down,
// instead of hanging the invoice request.
const connection = new IORedis(env.REDIS_URL, { enableOfflineQueue: false });

export const notificationQueue = new Queue<InvoiceCreatedJob>(NOTIFICATION_QUEUE, {
  connection,
  defaultJobOptions: {
    attempts: 5,                                      // automatic retries
    backoff: { type: "exponential", delay: 2000 },    // 2s, 4s, 8s, 16s
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },                    // keep failed jobs for inspection
  },
});

export async function enqueueInvoiceCreated(data: InvoiceCreatedJob) {
  // A fixed jobId means the same invoice can never be queued twice
  await notificationQueue.add("invoice-created", data, {
    jobId: `invoice-created-${data.invoiceId}`,
  });
}