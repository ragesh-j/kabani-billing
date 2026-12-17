import { Request, Response } from "express";
import { NotificationModel } from "../models/notification.model";
import { ok, fail } from "../utils/api-response";

const userId = (res: Response) => res.locals.userId as string;

export async function listNotifications(_req: Request, res: Response) {
  const uid = userId(res);
  const [items, unreadCount] = await Promise.all([
    NotificationModel.find({ userId: uid }).sort({ createdAt: -1 }).limit(30),
    NotificationModel.countDocuments({ userId: uid, read: false }),
  ]);
  return ok(res, { items, unreadCount });
}

export async function markNotificationRead(req: Request, res: Response) {
  const n = await NotificationModel.findOneAndUpdate(
    { _id: req.params.id, userId: userId(res) },
    { read: true },
    { returnDocument: "after" }
  );
  if (!n) return fail(res, 404, "Notification not found");
  return ok(res, n);
}

export async function markAllNotificationsRead(_req: Request, res: Response) {
  await NotificationModel.updateMany({ userId: userId(res), read: false }, { read: true });
  return ok(res, { updated: true });
}