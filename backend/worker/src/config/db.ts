import mongoose from "mongoose";
import { env } from "./env";

export async function connectDb() {
  await mongoose.connect(env.MONGO_URI, { dbName: env.NOTIFICATIONS_MONGO_DB });
  console.log("worker: MongoDB connected");
}