"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { TransactionDetailDTO } from "@/lib/services/transaction.service";
import { formatDateTime, formatNumber, formatRupiah } from "@/lib/utils/format";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { ReceiptModal } from "@/components/kasir/ReceiptModal";
import { VoidConfirmModal } from "./VoidConfirmModal";

interface TransactionDetailClientProps {
  detail: TransactionDetailDTO;
  isAdmin: boolean;
}

export function TransactionDetailClient({
  detail,
  isAdmin,
}: TransactionDetailClientProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [showReceipt, setShowReceipt] = useState(false);
  const [isVoidOpen, setIsVoidOpen] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);
  const [isVoiding, setIsVoiding] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "danger";
    message: string;
  } | null>(null);

  const isVoid = detail.status === "void";

  async function handleConfirmVoid() {
    if (isVoiding) return;
    setVoidError(null);
    setIsVoiding(true);

    try {
      const response = await fetch(`/api/transaksi/${detail.id}/void`, {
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

      setIsVoidOpen(false);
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

  return (
    <>
      <div className="no-print d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h1 className="h4 fw-bold mb-1">
              Detail Transaksi — {detail.invoice_number}
            </h1>
            <p className="text-muted mb-0 small">
              Informasi lengkap item dan pembayaran transaksi
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <Link href="/transaksi" className="btn btn-light border">
              <i className="ri-arrow-left-line me-1" />
              Kembali
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowReceipt(true)}
            >
              <i className="ri-printer-line me-1" />
              Cetak Struk
            </button>
            {isAdmin && !isVoid && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setVoidError(null);
                  setIsVoidOpen(true);
                }}
              >
                <i className="ri-close-circle-line me-1" />
                Void Transaksi
              </button>
            )}
          </div>
        </div>

        <AlertBanner
          type={feedback?.type ?? "success"}
          message={feedback?.message ?? null}
          onDismiss={() => setFeedback(null)}
        />

        <div className="row g-3">
          {/* Info Header */}
          <div className="col-12 col-lg-8">
            <div className="card mb-3">
              <div className="card-header">
                <h2 className="h6 fw-bold mb-0">Informasi Transaksi</h2>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-sm-6 col-md-3">
                    <div className="small text-muted">Invoice</div>
                    <div className="fw-bold text-primary">
                      {detail.invoice_number}
                    </div>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="small text-muted">Tanggal</div>
                    <div className="fw-medium">
                      {formatDateTime(detail.transaction_date)}
                    </div>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="small text-muted">Kasir</div>
                    <div className="fw-medium">{detail.cashier_name}</div>
                  </div>
                  <div className="col-sm-6 col-md-3">
                    <div className="small text-muted">Status</div>
                    <div>
                      {isVoid ? (
                        <span className="badge bg-danger-subtle text-danger">
                          VOID
                        </span>
                      ) : (
                        <span className="badge bg-success-subtle text-success">
                          Selesai
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabel Item */}
            <div className="card">
              <div className="card-header">
                <h2 className="h6 fw-bold mb-0">Daftar Item Transaksi</h2>
              </div>
              <div className="card-body">
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr>
                        <th style={{ width: 55 }}>No</th>
                        <th>Produk</th>
                        <th>Harga</th>
                        <th>Quantity</th>
                        <th>Satuan</th>
                        <th className="text-end">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.items.map((item, idx) => (
                        <tr key={`${item.product_id}-${idx}`}>
                          <td>{idx + 1}</td>
                          <td>
                            <div className="fw-medium">{item.name}</div>
                            <code className="small text-muted">{item.code}</code>
                          </td>
                          <td className="text-nowrap">
                            {formatRupiah(item.price)}
                          </td>
                          <td className="fw-semibold">
                            {formatNumber(item.quantity)}
                          </td>
                          <td>{item.unit}</td>
                          <td className="text-end fw-semibold text-nowrap">
                            {formatRupiah(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* Ringkasan */}
          <div className="col-12 col-lg-4">
            <div className="card">
              <div className="card-header">
                <h2 className="h6 fw-bold mb-0">Ringkasan Pembayaran</h2>
              </div>
              <div className="card-body d-flex flex-column gap-2">
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Subtotal</span>
                  <span className="fw-semibold">
                    {formatRupiah(detail.subtotal)}
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Diskon</span>
                  <span className="fw-semibold">
                    {formatRupiah(detail.discount)}
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Pajak ({detail.tax_rate}%)</span>
                  <span className="fw-semibold">
                    {formatRupiah(detail.tax)}
                  </span>
                </div>

                <hr className="my-1" />

                <div className="d-flex justify-content-between align-items-center">
                  <span className="fw-bold">Grand Total</span>
                  <span className="fw-bold fs-5 text-primary">
                    {formatRupiah(detail.grandtotal)}
                  </span>
                </div>

                <hr className="my-1" />

                <div className="d-flex justify-content-between">
                  <span className="text-muted">Pembayaran</span>
                  <span className="fw-semibold">
                    {formatRupiah(detail.payment)}
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Kembalian</span>
                  <span className="fw-bold text-success">
                    {formatRupiah(detail.change)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ReceiptModal
        receipt={showReceipt ? detail : null}
        onNewTransaction={() => setShowReceipt(false)}
        closeLabel="Tutup"
      />

      <VoidConfirmModal
        target={
          isVoidOpen
            ? {
                id: detail.id,
                invoice_number: detail.invoice_number,
                grandtotal: detail.grandtotal,
                cashier_name: detail.cashier_name,
              }
            : null
        }
        isLoading={isVoiding}
        errorMessage={voidError}
        onConfirm={handleConfirmVoid}
        onClose={() => setIsVoidOpen(false)}
      />
    </>
  );
}
