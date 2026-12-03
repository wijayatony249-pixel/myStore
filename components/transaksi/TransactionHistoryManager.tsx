"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PaginatedResult } from "@/lib/services/category.service";
import type { ReceiptDTO } from "@/lib/services/pos.service";
import type {
  CashierOption,
  TransactionSummaryDTO,
} from "@/lib/services/transaction.service";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Pagination } from "@/components/ui/Pagination";
import { ReceiptModal } from "@/components/kasir/ReceiptModal";
import { VoidConfirmModal, type VoidTargetInfo } from "./VoidConfirmModal";

interface TransactionHistoryManagerProps {
  initialData: PaginatedResult<TransactionSummaryDTO>;
  isAdmin: boolean;
  cashiers: CashierOption[];
  initialFilters: {
    search: string;
    from: string;
    to: string;
    cashier: string;
  };
}

export function TransactionHistoryManager({
  initialData,
  isAdmin,
  cashiers,
  initialFilters,
}: TransactionHistoryManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [search, setSearch] = useState(initialFilters.search);
  const [dateFrom, setDateFrom] = useState(initialFilters.from);
  const [dateTo, setDateTo] = useState(initialFilters.to);
  const [cashier, setCashier] = useState(initialFilters.cashier);

  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  // Reprint state
  const [loadingPrintId, setLoadingPrintId] = useState<number | null>(null);
  const [receipt, setReceipt] = useState<ReceiptDTO | null>(null);

  // Void state
  const [voidTarget, setVoidTarget] = useState<VoidTargetInfo | null>(null);
  const [voidError, setVoidError] = useState<string | null>(null);
  const [isVoiding, setIsVoiding] = useState(false);

  function navigateWithFilters(paramsObj: {
    search: string;
    from: string;
    to: string;
    cashier: string;
    page: number;
  }) {
    const params = new URLSearchParams();
    if (paramsObj.search.trim()) params.set("search", paramsObj.search.trim());
    if (paramsObj.from) params.set("from", paramsObj.from);
    if (paramsObj.to) params.set("to", paramsObj.to);
    if (isAdmin && paramsObj.cashier) params.set("cashier", paramsObj.cashier);
    if (paramsObj.page > 1) params.set("page", String(paramsObj.page));

    const query = params.toString();
    startTransition(() => {
      router.push(query ? `/transaksi?${query}` : "/transaksi");
    });
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWithFilters({
      search,
      from: dateFrom,
      to: dateTo,
      cashier,
      page: 1,
    });
  }

  function handleResetFilters() {
    setSearch("");
    setDateFrom("");
    setDateTo("");
    setCashier("");
    navigateWithFilters({
      search: "",
      from: "",
      to: "",
      cashier: "",
      page: 1,
    });
  }

  async function handleOpenReprint(transactionId: number) {
    setFeedback(null);
    setLoadingPrintId(transactionId);
    try {
      const response = await fetch(`/api/transaksi/${transactionId}`);
      const payload = (await response.json()) as {
        data?: ReceiptDTO;
        error?: string;
      };

      if (!response.ok || !payload.data) {
        setFeedback({
          type: "danger",
          message: payload.error ?? "Gagal memuat data struk transaksi.",
        });
        return;
      }

      setReceipt(payload.data);
    } catch {
      setFeedback({
        type: "danger",
        message: "Gagal memuat data struk transaksi.",
      });
    } finally {
      setLoadingPrintId(null);
    }
  }

  async function handleConfirmVoid() {
    if (!voidTarget || isVoiding) return;
    setVoidError(null);
    setIsVoiding(true);

    try {
      const response = await fetch(`/api/transaksi/${voidTarget.id}/void`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        message?: string;
        error?: string;
      };

      if (!response.ok) {
        setVoidError(
          payload.error ?? "Transaksi gagal dibatalkan. Silakan coba lagi."
        );
        setIsVoiding(false);
        return;
      }

      setVoidTarget(null);
      setIsVoiding(false);
      setFeedback({
        type: "success",
        message:
          payload.message ??
          "Transaksi berhasil dibatalkan. Stok telah dikembalikan.",
      });
      startTransition(() => {
        router.refresh();
      });
    } catch {
      setVoidError("Transaksi gagal dibatalkan. Silakan coba lagi.");
      setIsVoiding(false);
    }
  }

  const hasActiveFilter = Boolean(
    initialFilters.search ||
      initialFilters.from ||
      initialFilters.to ||
      (isAdmin && initialFilters.cashier)
  );

  return (
    <>
      <div className="no-print d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h1 className="h4 fw-bold mb-1">Riwayat Transaksi</h1>
            <p className="text-muted mb-0 small">
              {isAdmin
                ? "Daftar seluruh transaksi penjualan toko"
                : "Daftar transaksi penjualan Anda"}
            </p>
          </div>
        </div>

        <AlertBanner
          type={feedback?.type ?? "success"}
          message={feedback?.message ?? null}
          onDismiss={() => setFeedback(null)}
        />

        <div className="card">
          <div className="card-header">
            <form onSubmit={handleFilterSubmit} className="row g-2 align-items-end">
              <div className="col-12 col-md-3">
                <label htmlFor="txSearch" className="form-label small fw-medium mb-1">
                  Cari Invoice
                </label>
                <div className="input-group input-group-sm">
                  <span className="input-group-text bg-light">
                    <i className="ri-search-line text-muted" />
                  </span>
                  <input
                    id="txSearch"
                    type="text"
                    className="form-control"
                    placeholder="Nomor invoice..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="col-6 col-md-2">
                <label htmlFor="txDateFrom" className="form-label small fw-medium mb-1">
                  Tanggal Mulai
                </label>
                <input
                  id="txDateFrom"
                  type="date"
                  className="form-control form-control-sm"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>

              <div className="col-6 col-md-2">
                <label htmlFor="txDateTo" className="form-label small fw-medium mb-1">
                  Tanggal Akhir
                </label>
                <input
                  id="txDateTo"
                  type="date"
                  className="form-control form-control-sm"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>

              {isAdmin && (
                <div className="col-12 col-md-3">
                  <label htmlFor="txCashier" className="form-label small fw-medium mb-1">
                    Kasir
                  </label>
                  <select
                    id="txCashier"
                    className="form-select form-select-sm"
                    value={cashier}
                    onChange={(e) => setCashier(e.target.value)}
                  >
                    <option value="">Semua Kasir</option>
                    {cashiers.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.name} (@{c.username})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="col-auto d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-sm btn-primary"
                  disabled={isPending}
                >
                  Terapkan
                </button>
                {hasActiveFilter && (
                  <button
                    type="button"
                    className="btn btn-sm btn-light border"
                    onClick={handleResetFilters}
                    disabled={isPending}
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card-body">
            {isPending ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary mb-2" role="status" />
                <div className="text-muted small">Memuat riwayat transaksi...</div>
              </div>
            ) : initialData.items.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <i className="ri-file-list-3-line fs-1 d-block mb-2 opacity-50" />
                <div className="fw-medium">
                  {hasActiveFilter
                    ? "Transaksi tidak ditemukan."
                    : "Belum ada transaksi."}
                </div>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: 55 }}>No</th>
                      <th>Invoice</th>
                      <th>Tanggal</th>
                      <th>Kasir</th>
                      <th>Subtotal</th>
                      <th>Diskon</th>
                      <th>Pajak</th>
                      <th>Grand Total</th>
                      <th>Status</th>
                      <th className="text-end" style={{ width: 230 }}>
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {initialData.items.map((item, idx) => {
                      const rowNumber =
                        (initialData.page - 1) * initialData.pageSize + idx + 1;
                      const isVoid = item.status === "void";

                      return (
                        <tr key={item.id}>
                          <td>{rowNumber}</td>
                          <td>
                            <code className="text-primary fw-semibold">
                              {item.invoice_number}
                            </code>
                          </td>
                          <td className="text-muted small text-nowrap">
                            {formatDateTime(item.transaction_date)}
                          </td>
                          <td>{item.cashier_name}</td>
                          <td className="text-nowrap">
                            {formatRupiah(item.subtotal)}
                          </td>
                          <td className="text-nowrap">
                            {formatRupiah(item.discount)}
                          </td>
                          <td className="text-nowrap">
                            {formatRupiah(item.tax)}
                          </td>
                          <td className="fw-bold text-nowrap">
                            {formatRupiah(item.grandtotal)}
                          </td>
                          <td>
                            {isVoid ? (
                              <span className="badge bg-danger-subtle text-danger">
                                Void
                              </span>
                            ) : (
                              <span className="badge bg-success-subtle text-success">
                                Selesai
                              </span>
                            )}
                          </td>
                          <td className="text-end text-nowrap">
                            <div className="d-inline-flex gap-1">
                              <Link
                                href={`/transaksi/${item.id}`}
                                className="btn btn-sm btn-outline-primary"
                              >
                                <i className="ri-eye-line me-1" />
                                Detail
                              </Link>
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => handleOpenReprint(item.id)}
                                disabled={loadingPrintId === item.id}
                              >
                                <i className="ri-printer-line me-1" />
                                {loadingPrintId === item.id ? "..." : "Cetak"}
                              </button>
                              {isAdmin && !isVoid && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => {
                                    setVoidError(null);
                                    setVoidTarget({
                                      id: item.id,
                                      invoice_number: item.invoice_number,
                                      grandtotal: item.grandtotal,
                                      cashier_name: item.cashier_name,
                                    });
                                  }}
                                >
                                  <i className="ri-close-circle-line me-1" />
                                  Void
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <Pagination
              currentPage={initialData.page}
              totalPages={initialData.totalPages}
              totalItems={initialData.totalItems}
              pageSize={initialData.pageSize}
              onPageChange={(nextPage) =>
                navigateWithFilters({
                  search: initialFilters.search,
                  from: initialFilters.from,
                  to: initialFilters.to,
                  cashier: initialFilters.cashier,
                  page: nextPage,
                })
              }
              disabled={isPending}
            />
          </div>
        </div>
      </div>

      <ReceiptModal
        receipt={receipt}
        onNewTransaction={() => setReceipt(null)}
        closeLabel="Tutup"
      />

      <VoidConfirmModal
        target={voidTarget}
        isLoading={isVoiding}
        errorMessage={voidError}
        onConfirm={handleConfirmVoid}
        onClose={() => setVoidTarget(null)}
      />
    </>
  );
}
