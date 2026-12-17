import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { InvoiceForm } from "@/components/invoices/invoice-form";

export default function NewInvoicePage() {
  return (
    <div className="max-w-4xl">
      <Link href="/invoices" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} aria-hidden /> Invoices
      </Link>
      <h1 className="mb-6 text-2xl font-semibold">New invoice</h1>
      <InvoiceForm />
    </div>
  );
}