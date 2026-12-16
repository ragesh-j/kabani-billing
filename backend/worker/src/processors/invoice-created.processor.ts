import { NotificationModel } from "../models/notification.model";

export type InvoiceCreatedJob = {
  userId: string;
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  total: number;
};

export async function processInvoiceCreated(data: InvoiceCreatedJob) {
  const dedupeKey = `invoice-created-${data.invoiceId}`;

  // Idempotent save: inserts only if this key doesn't exist yet.
  // A retried job finds the existing notification and changes nothing.
  const notification = await NotificationModel.findOneAndUpdate(
    { dedupeKey },
    {
      $setOnInsert: {
        userId: data.userId,
        type: "invoice_created",
        title: "Invoice created successfully",
        message: `${data.invoiceNumber} for ${data.customerName} was created`,
        data: {
          invoiceId: data.invoiceId,
          invoiceNumber: data.invoiceNumber,
          total: data.total,
        },
        dedupeKey,
      },
    },
    { upsert: true, new: true }
  );

  // Task 6: emit the Socket.IO event to notification.userId here.
  // It runs on every attempt, so a retry after a failed emit still delivers.

  return { notificationId: String(notification._id) };
}