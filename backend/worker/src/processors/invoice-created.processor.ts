import { NotificationModel } from "../models/notification.model";
import { emitToUser } from "../realtime/emitter";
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

    // Saved first, then pushed live. If the emit throws, BullMQ retries; the
  // save is idempotent, so a retry never creates a second notification.
  emitToUser(data.userId, "notification:new", {
    id: String(notification._id),
    type: notification.type,
    title: notification.title,
    message: notification.message,
    data: notification.data,
    read: notification.read,
    createdAt: notification.createdAt,
  });

  return { notificationId: String(notification._id) };

}