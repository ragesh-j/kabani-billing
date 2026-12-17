const formatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });

export const formatMoney = (paise: number) => formatter.format(paise / 100);
// "1500.50" -> 150050. Returns null if the text isn't a valid amount.
export function rupeesToPaise(input: string): number | null {
  const m = input.trim().match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

// 150050 -> "1500.50" (for pre-filling the edit form)
export function paiseToRupees(paise: number): string {
  return (paise / 100).toFixed(2);
}