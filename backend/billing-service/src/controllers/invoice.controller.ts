import { Request, Response } from "express";
import { z } from "zod";
import { CustomerModel } from "../models/customer.model";
import { InvoiceModel } from "../models/invoice.model";
import { nextInvoiceNumber } from "../services/invoice-number";
import { enqueueInvoiceCreated } from "../queues/notification.queue";
import { calculateInvoice } from "../utils/money";
import { ok, fail } from "../utils/api-response";

const userId = (res: Response) => res.locals.userId as string;
const withCustomer = { path: "customer", select: "name email" }; // populated docs keep _id

// unitPrice is in paise (integer). Limits keep totals within safe-integer range.
const lineItemSchema = z.object({
  description: z.string().trim().min(1).max(200),
  quantity: z.number().int().min(1).max(100_000),
  unitPrice: z.number().int().min(1).max(1_000_000_000),
});

export const invoiceSchema = z.object({
  customerId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid customer"),
  items: z.array(lineItemSchema).min(1, "Add at least one line item").max(50),
});

export async function listInvoices(req: Request, res: Response) {
  const filter: Record<string, unknown> = { userId: userId(res) };
  if (req.query.status === "paid" || req.query.status === "unpaid") {
    filter.status = req.query.status;
  }
  const invoices = await InvoiceModel.find(filter).sort({ createdAt: -1 }).populate(withCustomer);
  return ok(res, invoices);
}

export async function getInvoice(req: Request, res: Response) {
  const invoice = await InvoiceModel.findOne({ _id: req.params.id, userId: userId(res) }).populate(
    withCustomer
  );
  if (!invoice) return fail(res, 404, "Invoice not found");
  return ok(res, invoice);
}

export async function createInvoice(req: Request, res: Response) {
  const uid = userId(res);
  const { customerId, items } = req.body;

  const customer = await CustomerModel.findOne({ _id: customerId, userId: uid }).select("name");
  if (!customer) return fail(res, 404, "Customer not found");

  const calculated = calculateInvoice(items);
  const number = await nextInvoiceNumber(uid);
  const invoice = await InvoiceModel.create({
    userId: uid,
    number,
    customer: customerId,
    ...calculated,
  });
  await invoice.populate(withCustomer);

  // Only after the invoice is saved. A queue failure must never fail the invoice.
  try {
    await enqueueInvoiceCreated({
      userId: uid,
      invoiceId: invoice.id,
      invoiceNumber: invoice.number,
      customerName: customer.name,
      total: invoice.total,
    });
  } catch (err) {
    console.error("Failed to enqueue notification job", err);
  }

  return ok(res, invoice, 201);
}

export async function updateInvoice(req: Request, res: Response) {
  const uid = userId(res);
  const { customerId, items } = req.body;

  if (!(await CustomerModel.exists({ _id: customerId, userId: uid }))) {
    return fail(res, 404, "Customer not found");
  }

  // The status filter makes "only unpaid can be edited" atomic
  const invoice = await InvoiceModel.findOneAndUpdate(
    { _id: req.params.id, userId: uid, status: "unpaid" },
    { customer: customerId, ...calculateInvoice(items) },
    { new: true }
  ).populate(withCustomer);

  if (!invoice) {
    const exists = await InvoiceModel.exists({ _id: req.params.id, userId: uid });
    return exists ? fail(res, 409, "Paid invoices cannot be edited") : fail(res, 404, "Invoice not found");
  }
  return ok(res, invoice);
}

export async function markInvoicePaid(req: Request, res: Response) {
  const uid = userId(res);
  const invoice = await InvoiceModel.findOneAndUpdate(
    { _id: req.params.id, userId: uid, status: "unpaid" },
    { status: "paid", paidAt: new Date() },
    { new: true }
  ).populate(withCustomer);

  if (!invoice) {
    const exists = await InvoiceModel.exists({ _id: req.params.id, userId: uid });
    return exists ? fail(res, 409, "Invoice is already paid") : fail(res, 404, "Invoice not found");
  }
  return ok(res, invoice);
}