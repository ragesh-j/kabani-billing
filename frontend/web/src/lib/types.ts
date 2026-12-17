export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  updatedAt: string;
};
export type LineItem = {
  description: string;
  quantity: number;
  unitPrice: number; // paise
  lineTotal: number; // paise
};

export type InvoiceStatus = "unpaid" | "paid";

export type Invoice = {
  id: string;
  number: string;
  customer: { id: string; name: string; email: string } | null;
  items: LineItem[];
  total: number; // paise
  status: InvoiceStatus;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  data: { invoiceId?: string; invoiceNumber?: string; total?: number };
  read: boolean;
  createdAt: string;
};