import mongoose, { Schema } from "mongoose";
import { env } from "../config/env";
import { jsonOptions } from "../utils/to-json";

// Same collection the worker writes to, but a different database on the same server
const notificationSchema = new Schema(
  {
    userId: String,
    type: String,
    title: String,
    message: String,
    data: Schema.Types.Mixed,
    read: Boolean,
  },
  { timestamps: true, toJSON: jsonOptions, collection: "notifications" }
);

const notificationsDb = mongoose.connection.useDb(env.NOTIFICATIONS_MONGO_DB, { useCache: true });
export const NotificationModel = notificationsDb.model("Notification", notificationSchema);