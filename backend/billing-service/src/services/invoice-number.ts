import { CounterModel } from "../models/counter.model";

// Atomic increment, so two simultaneous requests never get the same number
export async function nextInvoiceNumber(userId: string) {
  const counter = await CounterModel.findOneAndUpdate(
    { _id: userId },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `INV-${String(counter.seq).padStart(3, "0")}`;
}