import { CheckCircle2, Clock } from "lucide-react";
import { InvoiceStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  const paid = status === "paid";
  const Icon = paid ? CheckCircle2 : Clock;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
        paid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
      }`}
    >
      <Icon size={12} aria-hidden />
      {paid ? "Paid" : "Unpaid"}
    </span>
  );
}