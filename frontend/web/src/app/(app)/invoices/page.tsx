"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, FileText, Plus } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/money";
import { Invoice } from "@/lib/types";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/invoices/status-badge";

const filters = [
  { value: "", label: "All" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
] as const;

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [status, setStatus] = useState<string>("");
  const [error, setError] = useState("");

 const fetchInvoices = useCallback(() => {
  api<Invoice[]>(`/api/invoices${status ? `?status=${status}` : ""}`)
    .then(setInvoices)
    .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load invoices"));
}, [status]);

useEffect(() => {
  fetchInvoices();
}, [fetchInvoices]);

const retry = () => {
  setError("");
  setInvoices(null);
  fetchInvoices();
};

  const newButton = (
    <Link href="/invoices/new" className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
      <Plus size={16} aria-hidden /> New invoice
    </Link>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Invoices</h1>
          <p className="mt-1 text-sm text-slate-500">Create, track and mark invoices as paid.</p>
        </div>
        {newButton}
      </div>

      <div className="mt-6 inline-flex rounded-lg border border-slate-200 bg-white p-1" role="group" aria-label="Filter by status">
        {filters.map((f) => (
          <button key={f.value} onClick={() => {
              setStatus(f.value);
              setInvoices(null);
              setError("");
            }} aria-pressed={status === f.value}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${status === f.value ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mt-6 flex items-center justify-between rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <span className="flex items-center gap-2"><AlertCircle size={16} aria-hidden /> {error}</span>
          <button onClick={retry} className="font-medium underline">Retry</button>
        </div>
      )}

      {!invoices && !error && (
        <div className="mt-4 space-y-2" role="status" aria-label="Loading invoices">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      )}

      {invoices?.length === 0 && (
        <div className="mt-4">
          <EmptyState icon={FileText}
            title={status ? `No ${status} invoices` : "No invoices yet"}
            description={status ? "Try a different filter." : "Create your first invoice to start tracking payments."}
            action={!status ? newButton : undefined} />
        </div>
      )}

      {invoices && invoices.length > 0 && (
        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Invoice</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="hidden px-4 py-3 font-medium sm:table-cell">Date</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium">
                    <Link href={`/invoices/${inv.id}`} className="text-indigo-600 hover:underline">{inv.number}</Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{inv.customer?.name ?? "Deleted customer"}</td>
                  <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{new Date(inv.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-3 text-right font-medium">{formatMoney(inv.total)}</td>
                  <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}