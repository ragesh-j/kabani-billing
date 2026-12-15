import { Schema, model } from "mongoose";
import { jsonOptions } from "../utils/to-json";

const customerSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: "" },
  },
  { timestamps: true, toJSON: jsonOptions }
);

customerSchema.index({ userId: 1, email: 1 }, { unique: true });

export const CustomerModel = model("Customer", customerSchema);