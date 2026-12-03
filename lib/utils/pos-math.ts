export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundQuantity(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export interface TransactionTotals {
  subtotal: number;
  discount: number;
  taxRate: number;
  tax: number;
  grandtotal: number;
}

export function calculateTransactionTotals(params: {
  items: ReadonlyArray<{ price: number; quantity: number }>;
  discount: number;
  taxRatePercent: number;
}): TransactionTotals {
  const subtotal = roundCurrency(
    params.items.reduce(
      (sum, item) => sum + roundCurrency(item.price * item.quantity),
      0
    )
  );
  const safeDiscount = Math.min(
    Math.max(0, roundCurrency(params.discount)),
    subtotal
  );
  const taxableSubtotal = Math.max(0, roundCurrency(subtotal - safeDiscount));
  const tax = roundCurrency(
    taxableSubtotal * (Math.max(0, params.taxRatePercent) / 100)
  );
  const grandtotal = roundCurrency(subtotal - safeDiscount + tax);

  return {
    subtotal,
    discount: safeDiscount,
    taxRate: params.taxRatePercent,
    tax,
    grandtotal,
  };
}
