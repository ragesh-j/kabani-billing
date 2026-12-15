import { Request, Response } from "express";
import { InvoiceModel } from "../models/invoice.model";
import { ok } from "../utils/api-response";

export async function getDashboard(_req: Request, res: Response) {
  const rows = await InvoiceModel.aggregate([
    { $match: { userId: res.locals.userId } },
    { $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: "$total" } } },
  ]);

  const by = (status: string) => rows.find((r) => r._id === status);
  const paid = by("paid");
  const unpaid = by("unpaid");

  // All amounts in paise; the frontend formats them
  return ok(res, {
    invoiceCount: (paid?.count ?? 0) + (unpaid?.count ?? 0),
    paidCount: paid?.count ?? 0,
    unpaidCount: unpaid?.count ?? 0,
    paidAmount: paid?.amount ?? 0,
    unpaidAmount: unpaid?.amount ?? 0,
    totalBilled: (paid?.amount ?? 0) + (unpaid?.amount ?? 0),
  });
}