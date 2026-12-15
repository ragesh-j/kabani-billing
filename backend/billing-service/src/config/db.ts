import mongoose from "mongoose";
import { env } from "./env";

export async function connectDb() {
  await mongoose.connect(env.MONGO_URI, { dbName: env.BILLING_MONGO_DB });
  console.log("billing-service: MongoDB connected");
}