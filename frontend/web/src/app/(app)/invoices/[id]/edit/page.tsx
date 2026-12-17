"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Invoice } from "@/lib/types";
import { InvoiceForm } from "@/components/invoices/invoice-form";

export default function EditInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Invoice>(`/api/invoices/${id}`)
      .then((inv) => {
        // Paid invoices are locked: send the user back to the read-only view
        if (inv.status === "paid") router.replace(`/invoices/${id}`);
        else setInvoice(inv);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load invoice"));
  }, [id, router]);

  return (
    <div className="max-w-4xl">
      <Link href={`/invoices/${id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} aria-hidden /> Back to invoice
      </Link>
      <h1 className="mb-6 text-2xl font-semibold">Edit invoice</h1>

      {error && <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {!invoice && !error && (
        <div role="status" aria-label="Loading" className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      )}
      {invoice && <InvoiceForm invoice={invoice} />}
    </div>
  );
}