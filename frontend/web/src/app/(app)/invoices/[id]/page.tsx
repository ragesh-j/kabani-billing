"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { Invoice } from "@/lib/types";
import { StatusBadge } from "@/components/invoices/status-badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [paying, setPaying] = useState(false);

 const fetchInvoice = useCallback(() => {
  api<Invoice>(`/api/invoices/${id}`)
    .then(setInvoice)
    .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load invoice"));
}, [id]);

useEffect(() => {
  fetchInvoice();
}, [fetchInvoice]);

const retry = () => {
  setError("");
  fetchInvoice();
};

  async function markPaid() {
    setPaying(true);
    try {
      const updated = await api<Invoice>(`/api/invoices/${id}/pay`, { method: "PATCH" });
      setInvoice(updated);
      toast.success(`${updated.number} marked as paid`);
      setConfirming(false);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not mark as paid");
      setConfirming(false);
    } finally {
      setPaying(false);
    }
  }

  const back = (
    <Link href="/invoices" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900">
      <ArrowLeft size={16} aria-hidden /> Invoices
    </Link>
  );

  if (error) {
    return (
      <div className="max-w-4xl">
        {back}
        <div role="alert" className="flex items-center justify-between rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <span className="flex items-center gap-2"><AlertCircle size={16} aria-hidden /> {error}</span>
          <button onClick={retry} className="font-medium underline">Retry</button>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="max-w-4xl">
        {back}
        <div role="status" aria-label="Loading invoice" className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      {back}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{invoice.number}</h1>
          <StatusBadge status={invoice.status} />
        </div>

        {invoice.status === "unpaid" && (
          <div className="flex gap-2">
            <Link href={`/invoices/${invoice.id}/edit`}
              className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
              <Pencil size={16} aria-hidden /> Edit
            </Link>
            <button onClick={() => setConfirming(true)}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">
              <CheckCircle2 size={16} aria-hidden /> Mark as paid
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        <div>
          <p className="text-xs uppercase text-slate-500">Customer</p>
          <p className="mt-1 font-medium">{invoice.customer?.name ?? "Deleted customer"}</p>
          <p className="text-sm text-slate-500">{invoice.customer?.email}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">Created</p>
          <p className="mt-1 font-medium">{new Date(invoice.createdAt).toLocaleDateString("en-IN")}</p>
        </div>
        <div>
          <p className="text-xs uppercase text-slate-500">{invoice.status === "paid" ? "Paid on" : "Status"}</p>
          <p className="mt-1 font-medium">
            {invoice.paidAt ? new Date(invoice.paidAt).toLocaleDateString("en-IN") : "Awaiting payment"}
          </p>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 text-right font-medium">Qty</th>
              <th className="px-4 py-3 text-right font-medium">Unit price</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoice.items.map((it, i) => (
              <tr key={i}>
                <td className="px-4 py-3">{it.description}</td>
                <td className="px-4 py-3 text-right">{it.quantity}</td>
                <td className="px-4 py-3 text-right">{formatMoney(it.unitPrice)}</td>
                <td className="px-4 py-3 text-right font-medium">{formatMoney(it.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-slate-200 bg-slate-50">
              <td colSpan={3} className="px-4 py-3 text-right font-medium">Total</td>
              <td className="px-4 py-3 text-right text-lg font-semibold">{formatMoney(invoice.total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {confirming && (
        <ConfirmDialog
          title="Mark invoice as paid?"
          message={`${invoice.number} for ${formatMoney(invoice.total)} will be marked as paid. A paid invoice can no longer be edited.`}
          confirmLabel="Yes, mark as paid"
          busy={paying}
          onConfirm={markPaid}
          onCancel={() => setConfirming(false)}
        />
      )}
    </div>
  );
}