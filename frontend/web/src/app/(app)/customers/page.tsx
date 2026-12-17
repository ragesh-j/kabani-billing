"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Pencil, Plus, Search, Users } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Customer } from "@/lib/types";
import { EmptyState } from "@/components/ui/empty-state";
import { CustomerFormModal } from "@/components/customers/customer-form-modal";

// undefined = closed, null = add mode, Customer = edit mode
type ModalState = undefined | null | Customer;

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<ModalState>(undefined);

const fetchCustomers = useCallback(() => {
  api<Customer[]>("/api/customers")
    .then(setCustomers)
    .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load customers"));
}, []);

useEffect(() => {
  fetchCustomers();
}, [fetchCustomers]);

const retry = () => {
  setError("");
  setCustomers(null);
  fetchCustomers();
};

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !customers) return customers;
    return customers.filter((c) => c.name.toLowerCase().includes(q) || c.email.includes(q));
  }, [customers, query]);

  function onSaved(saved: Customer) {
    setCustomers((list) => {
      if (!list) return [saved];
      const exists = list.some((c) => c.id === saved.id);
      const next = exists ? list.map((c) => (c.id === saved.id ? saved : c)) : [...list, saved];
      return next.sort((a, b) => a.name.localeCompare(b.name));
    });
    setModal(undefined);
  }

  const addButton = (
    <button
      onClick={() => setModal(null)}
      className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
    >
      <Plus size={16} aria-hidden /> Add customer
    </button>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Customers</h1>
          <p className="mt-1 text-sm text-slate-500">People and companies you bill.</p>
        </div>
        {customers && customers.length > 0 && addButton}
      </div>

      {error && (
        <div role="alert" className="mt-6 flex items-center justify-between rounded-lg bg-red-50 p-4 text-sm text-red-700">
          <span className="flex items-center gap-2">
            <AlertCircle size={16} aria-hidden /> {error}
          </span>
          <button onClick={retry} className="font-medium underline">
            Retry
          </button>
        </div>
      )}

      {/* Loading */}
      {!customers && !error && (
        <div className="mt-6 space-y-2" role="status" aria-label="Loading customers">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      )}

      {/* Empty */}
      {customers?.length === 0 && (
        <div className="mt-6">
          <EmptyState
            icon={Users}
            title="No customers yet"
            description="Add your first customer so you can start creating invoices for them."
            action={addButton}
          />
        </div>
      )}

      {/* List */}
      {customers && customers.length > 0 && (
        <>
          <div className="relative mt-6 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email"
              aria-label="Search customers"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Phone</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible?.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3 text-slate-600">{c.email}</td>
                    <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">{c.phone || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setModal(c)}
                        aria-label={`Edit ${c.name}`}
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Pencil size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visible?.length === 0 && (
              <p className="p-6 text-center text-sm text-slate-500">No customers match “{query}”.</p>
            )}
          </div>
        </>
      )}

      {modal !== undefined && (
        <CustomerFormModal customer={modal ?? undefined} onClose={() => setModal(undefined)} onSaved={onSaved} />
      )}
    </div>
  );
}