import { Router } from "express";
import { validate, validateIdParam } from "../middleware/validate";
import {
  createCustomer, customerSchema, getCustomer, listCustomers, updateCustomer,
} from "../controllers/customer.controller";
import {
  createInvoice, getInvoice, invoiceSchema, listInvoices, markInvoicePaid, updateInvoice,
} from "../controllers/invoice.controller";
import { getDashboard } from "../controllers/dashboard.controller";

export const apiRouter = Router();

apiRouter.param("id", validateIdParam);

apiRouter.get("/dashboard", getDashboard);

apiRouter.get("/customers", listCustomers);
apiRouter.post("/customers", validate(customerSchema), createCustomer);
apiRouter.get("/customers/:id", getCustomer);
apiRouter.put("/customers/:id", validate(customerSchema), updateCustomer);

apiRouter.get("/invoices", listInvoices);
apiRouter.post("/invoices", validate(invoiceSchema), createInvoice);
apiRouter.get("/invoices/:id", getInvoice);
apiRouter.put("/invoices/:id", validate(invoiceSchema), updateInvoice);
apiRouter.patch("/invoices/:id/pay", markInvoicePaid);