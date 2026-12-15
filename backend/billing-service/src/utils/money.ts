export type LineItemInput = { description: string; quantity: number; unitPrice: number };

export function calculateInvoice(items: LineItemInput[]) {
  const lines = items.map((item) => ({
    ...item,
    lineTotal: item.quantity * item.unitPrice,
  }));
  const total = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  return { items: lines, total };
}