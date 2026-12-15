import { Schema, model } from "mongoose";
import { jsonOptions } from "../utils/to-json";

const lineItemSchema = new Schema(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true }, // paise
    lineTotal: { type: Number, required: true }, // paise
  },
  { _id: false }
);

const invoiceSchema = new Schema(
  {
    userId: { type: String, required: true },
    number: { type: String, required: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    items: { type: [lineItemSchema], required: true },
    total: { type: Number, required: true }, // paise
    status: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    paidAt: { type: Date },
  },
  { timestamps: true, toJSON: jsonOptions }
);

invoiceSchema.index({ userId: 1, number: 1 }, { unique: true });
invoiceSchema.index({ userId: 1, createdAt: -1 });

export const InvoiceModel = model("Invoice", invoiceSchema);