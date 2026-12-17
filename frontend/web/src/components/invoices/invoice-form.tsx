"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { formatMoney, paiseToRupees, rupeesToPaise } from "@/lib/money";
import { Customer, Invoice } from "@/lib/types";

type Row = { key: number; description: string; quantity: string; unitPrice: string };
type RowErrors = Partial<Record<"description" | "quantity" | "unitPrice", string>>;

let rowKey = 0;
const blankRow = (): Row => ({ key: ++rowKey, description: "", quantity: "1", unitPrice: "" });

const inputClass = (invalid: boolean) =>
  `w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 ${
    invalid
      ? "border-red-400 focus:ring-red-100"
      : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
  }`;

// Parse one row. Returns the API item or the errors for that row.
function parseRow(r: Row): { item?: { description: string; quantity: number; unitPrice: number }; errors: RowErrors } {
  const errors: RowErrors = {};
  const quantity = Number(r.quantity);
  const unitPrice = rupeesToPaise(r.unitPrice);

  if (!r.description.trim()) errors.description = "Required";
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) errors.quantity = "Whole number ≥ 1";
  if (unitPrice === null || unitPrice < 1) errors.unitPrice = "Enter an amount";

  if (Object.keys(errors).length) return { errors };
  return { item: { description: r.description.trim(), quantity, unitPrice: unitPrice! }, errors };
}
const initialCustomerId = (c: unknown) => {
  const x = c as { id?: string; _id?: string } | null;
  return x?.id ?? x?._id ?? "";
};
export function InvoiceForm({ invoice }: { invoice?: Invoice }) {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [customerId, setCustomerId] = useState(
  initialCustomerId(invoice?.customer)
);
  const [rows, setRows] = useState<Row[]>(
    invoice
      ? invoice.items.map((i) => ({
          key: ++rowKey,
          description: i.description,
          quantity: String(i.quantity),
          unitPrice: paiseToRupees(i.unitPrice),
        }))
      : [blankRow()]
  );
  const [customerError, setCustomerError] = useState("");
  const [rowErrors, setRowErrors] = useState<Record<number, RowErrors>>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<Customer[]>("/api/customers")
      .then(setCustomers)
      .catch((e) => setLoadError(e instanceof ApiError ? e.message : "Failed to load customers"));
  }, []);

  const updateRow = (key: number, field: keyof Omit<Row, "key">, value: string) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, [field]: value } : r)));

  const removeRow = (key: number) => setRows((rs) => (rs.length > 1 ? rs.filter((r) => r.key !== key) : rs));

  // Live totals. Invalid rows count as 0 until fixed. The server recalculates anyway.
  const lineTotal = (r: Row) => {
    const q = Number(r.quantity);
    const p = rupeesToPaise(r.unitPrice);
    return Number.isInteger(q) && q > 0 && p !== null ? q * p : 0;
  };
  const total = rows.reduce((sum, r) => sum + lineTotal(r), 0);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const parsed = rows.map((r) => ({ key: r.key, ...parseRow(r) }));
    const errs = Object.fromEntries(parsed.map((p) => [p.key, p.errors]));
    setRowErrors(errs);
    setCustomerError(customerId ? "" : "Select a customer");

    if (!customerId || parsed.some((p) => !p.item)) return;

    setSaving(true);
    try {
      const saved = await api<Invoice>(invoice ? `/api/invoices/${invoice.id}` : "/api/invoices", {
        method: invoice ? "PUT" : "POST",
        body: JSON.stringify({ customerId, items: parsed.map((p) => p.item) }),
      });
     toast.success(invoice ? "Invoice updated" : `Invoice ${saved.number} created`);
      if (!invoice) {
        // Reset the form so the next "New invoice" starts clean
        setCustomerId("");
        setRows([blankRow()]);
        setRowErrors({});
        setCustomerError("");
      }
     router.push(invoice ? `/invoices/${saved.id}` : "/invoices");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong");
    }finally {
      setSaving(false);
    }
  }

  if (loadError) {
    return <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{loadError}</div>;
  }
  if (!customers) {
    return <div role="status" aria-label="Loading" className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />;
  }
  if (customers.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="font-medium">You need a customer first</p>
        <p className="mt-1 text-sm text-slate-500">Invoices are created for a customer.</p>
        <Link href="/customers" className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          Add a customer
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {formError && (
        <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <label htmlFor="customer" className="mb-1 block text-sm font-medium">
          Customer <span className="text-red-500" aria-hidden>*</span>
        </label>
        <select
          id="customer"
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
          aria-invalid={!!customerError}
          className={`${inputClass(!!customerError)} max-w-md bg-white`}
        >
          <option value="">Select a customer…</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
          ))}
        </select>
        {customerError && <p role="alert" className="mt-1 text-xs text-red-600">{customerError}</p>}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-4 font-medium">Line items</h2>

        <div className="hidden grid-cols-[1fr_90px_130px_120px_40px] gap-3 px-1 pb-2 text-xs font-medium uppercase text-slate-500 md:grid">
          <span>Description</span><span>Qty</span><span>Unit price (₹)</span><span className="text-right">Line total</span><span />
        </div>

        <ul className="space-y-4 md:space-y-3">
          {rows.map((r, i) => {
            const e = rowErrors[r.key] ?? {};
            return (
              <li key={r.key} className="grid gap-3 md:grid-cols-[1fr_90px_130px_120px_40px] md:items-start">
                <div>
                  <input aria-label={`Item ${i + 1} description`} placeholder="Description" value={r.description}
                    onChange={(ev) => updateRow(r.key, "description", ev.target.value)}
                    aria-invalid={!!e.description} className={inputClass(!!e.description)} />
                  {e.description && <p role="alert" className="mt-1 text-xs text-red-600">{e.description}</p>}
                </div>
                <div>
                  <input aria-label={`Item ${i + 1} quantity`} inputMode="numeric" placeholder="Qty" value={r.quantity}
                    onChange={(ev) => updateRow(r.key, "quantity", ev.target.value)}
                    aria-invalid={!!e.quantity} className={inputClass(!!e.quantity)} />
                  {e.quantity && <p role="alert" className="mt-1 text-xs text-red-600">{e.quantity}</p>}
                </div>
                <div>
                  <input aria-label={`Item ${i + 1} unit price in rupees`} inputMode="decimal" placeholder="0.00" value={r.unitPrice}
                    onChange={(ev) => updateRow(r.key, "unitPrice", ev.target.value)}
                    aria-invalid={!!e.unitPrice} className={inputClass(!!e.unitPrice)} />
                  {e.unitPrice && <p role="alert" className="mt-1 text-xs text-red-600">{e.unitPrice}</p>}
                </div>
                <p className="py-2 text-sm font-medium md:text-right" aria-label={`Item ${i + 1} line total`}>
                  {formatMoney(lineTotal(r))}
                </p>
                <button type="button" onClick={() => removeRow(r.key)} disabled={rows.length === 1}
                  aria-label={`Remove item ${i + 1}`}
                  className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400">
                  <Trash2 size={16} />
                </button>
              </li>
            );
          })}
        </ul>

        <button type="button" onClick={() => setRows((rs) => [...rs, blankRow()])}
          className="mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50">
          <Plus size={16} aria-hidden /> Add line item
        </button>

        <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
          <span className="font-medium">Total</span>
          <span className="text-2xl font-semibold" aria-live="polite">{formatMoney(total)}</span>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Link href={invoice ? `/invoices/${invoice.id}` : "/invoices"} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
          Cancel
        </Link>
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60">
          {saving && <Loader2 size={16} className="animate-spin" aria-hidden />}
          {saving ? "Saving..." : invoice ? "Save changes" : "Create invoice"}
        </button>
      </div>
    </form>
  );
}