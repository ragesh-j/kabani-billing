import { Request, Response } from "express";
import { z } from "zod";
import { CustomerModel } from "../models/customer.model";
import { ok, fail } from "../utils/api-response";

const userId = (res: Response) => res.locals.userId as string;

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  phone: z.string().trim().max(20).default(""),
});

export async function listCustomers(_req: Request, res: Response) {
  const customers = await CustomerModel.find({ userId: userId(res) }).sort({ name: 1 });
  return ok(res, customers);
}

export async function getCustomer(req: Request, res: Response) {
  const customer = await CustomerModel.findOne({ _id: req.params.id, userId: userId(res) });
  if (!customer) return fail(res, 404, "Customer not found");
  return ok(res, customer);
}

export async function createCustomer(req: Request, res: Response) {
  const customer = await CustomerModel.create({ ...req.body, userId: userId(res) });
  return ok(res, customer, 201);
}

export async function updateCustomer(req: Request, res: Response) {
  const customer = await CustomerModel.findOneAndUpdate(
    { _id: req.params.id, userId: userId(res) },
    req.body,
    { new: true, runValidators: true }
  );
  if (!customer) return fail(res, 404, "Customer not found");
  return ok(res, customer);
}