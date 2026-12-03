export const LOW_STOCK_THRESHOLD = 10;

export function formatRupiah(value: number | string): string {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    return "Rp 0";
  }
  const formatted = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numeric);
  return `Rp ${formatted}`;
}

export function formatNumber(value: number | string): string {
  const numeric = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numeric)) {
    return "0";
  }
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function formatDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export interface StockStatusInfo {
  label: "Stok Aman" | "Stok Menipis" | "Habis";
  badgeClass: string;
}

export function getStockStatus(stockValue: number | string): StockStatusInfo {
  const stock = typeof stockValue === "string" ? Number(stockValue) : stockValue;
  if (!Number.isFinite(stock) || stock <= 0) {
    return {
      label: "Habis",
      badgeClass: "bg-danger-subtle text-danger border border-danger-subtle",
    };
  }
  if (stock <= LOW_STOCK_THRESHOLD) {
    return {
      label: "Stok Menipis",
      badgeClass:
        "bg-warning-subtle text-warning-emphasis border border-warning-subtle",
    };
  }
  return {
    label: "Stok Aman",
    badgeClass: "bg-success-subtle text-success border border-success-subtle",
  };
}
