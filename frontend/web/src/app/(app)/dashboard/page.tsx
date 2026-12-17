"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, FileText, Wallet } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { formatMoney } from "@/lib/money";

type Stats = {
  invoiceCount: number;
  paidCount: number;
  unpaidCount: number;
  paidAmount: number;
  unpaidAmount: number;
  totalBilled: number;
};

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

 const fetchStats = useCallback(() => {
  api<Stats>("/api/dashboard")
    .then(setStats)
    .catch((e) => setError(e instanceof ApiError ? e.message : "Failed to load dashboard"));
}, []);

useEffect(() => {
  fetchStats();
}, [fetchStats]);

const retry = () => {
  setError("");
  setStats(null);
  fetchStats();
};

  const cards = stats && [
    { label: "Invoices", value: String(stats.invoiceCount), hint: "Total created", icon: FileText, tone: "bg-slate-100 text-slate-700" },
    { label: "Total billed", value: formatMoney(stats.totalBilled), hint: "Paid + unpaid", icon: Wallet, tone: "bg-indigo-100 text-indigo-700" },
    { label: "Paid", value: formatMoney(stats.paidAmount), hint: `${stats.paidCount} invoices`, icon: CheckCircle2, tone: "bg-emerald-100 text-emerald-700" },
    { label: "Unpaid", value: formatMoney(stats.unpaidAmount), hint: `${stats.unpaidCount} invoices`, icon: Clock, tone: "bg-amber-100 text-amber-700" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-500">A quick look at your billing.</p>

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

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {!stats && !error &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}

        {cards?.map(({ label, value, hint, icon: Icon, tone }) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-500">{label}</span>
              <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>
                <Icon size={18} aria-hidden />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold">{value}</p>
            <p className="mt-1 text-xs text-slate-400">{hint}</p>
          </div>
        ))}
      </div>
    </div>
  );
}