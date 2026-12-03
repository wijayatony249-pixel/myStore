"use client";

import { useState } from "react";
import type { ReceiptDTO } from "@/lib/services/pos.service";
import { formatNumber, formatRupiah } from "@/lib/utils/format";

type PrintFormat = "58mm" | "80mm" | "a4";

interface ReceiptModalProps {
  receipt: ReceiptDTO | null;
  onNewTransaction: () => void;
  closeLabel?: string;
}

function formatReceiptDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function ReceiptModal({
  receipt,
  onNewTransaction,
  closeLabel = "Transaksi Baru",
}: ReceiptModalProps) {
  const [printFormat, setPrintFormat] = useState<PrintFormat>("80mm");

  if (!receipt) return null;

  const isVoid = receipt.status === "void";
  const formatClass =
    printFormat === "58mm"
      ? "receipt-format-58mm"
      : printFormat === "80mm"
      ? "receipt-format-80mm"
      : "receipt-format-a4";

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content border-0 shadow">
            <div className="modal-header no-print">
              <div>
                <h2
                  className={`modal-title h6 fw-bold mb-0 ${
                    isVoid ? "text-danger" : "text-success"
                  }`}
                >
                  <i
                    className={`${
                      isVoid
                        ? "ri-close-circle-line"
                        : "ri-checkbox-circle-line"
                    } me-1`}
                  />
                  {isVoid
                    ? `Struk Transaksi (VOID) — ${receipt.invoice_number}`
                    : `Transaksi Berhasil — ${receipt.invoice_number}`}
                </h2>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Tutup"
                onClick={onNewTransaction}
              />
            </div>

            <div className="modal-body">
              <div className="no-print d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 pb-2 border-bottom">
                <span className="small text-muted fw-medium">
                  Format Cetak Struk:
                </span>
                <div className="btn-group btn-group-sm" role="group">
                  <button
                    type="button"
                    className={`btn ${
                      printFormat === "58mm"
                        ? "btn-primary"
                        : "btn-outline-secondary"
                    }`}
                    onClick={() => setPrintFormat("58mm")}
                  >
                    Thermal 58 mm
                  </button>
                  <button
                    type="button"
                    className={`btn ${
                      printFormat === "80mm"
                        ? "btn-primary"
                        : "btn-outline-secondary"
                    }`}
                    onClick={() => setPrintFormat("80mm")}
                  >
                    Thermal 80 mm
                  </button>
                  <button
                    type="button"
                    className={`btn ${
                      printFormat === "a4"
                        ? "btn-primary"
                        : "btn-outline-secondary"
                    }`}
                    onClick={() => setPrintFormat("a4")}
                  >
                    A4
                  </button>
                </div>
              </div>

              <div className={`receipt-print-area ${formatClass}`}>
                <div className="text-center mb-2">
                  <div className="fw-bold fs-6">myStore</div>
                  <div>Point of Sale</div>
                  {isVoid && (
                    <div className="fw-bold border border-dark mt-1 py-1">
                      *** STATUS: VOID (DIBATALKAN) ***
                    </div>
                  )}
                </div>

                <div className="receipt-divider" />

                <div className="d-flex justify-content-between">
                  <span>Invoice</span>
                  <span className="fw-bold">{receipt.invoice_number}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Tanggal</span>
                  <span>{formatReceiptDate(receipt.transaction_date)}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Kasir</span>
                  <span>{receipt.cashier_name}</span>
                </div>

                <div className="receipt-divider" />

                <div className="d-flex justify-content-between fw-bold mb-1">
                  <span>Produk</span>
                  <span>Subtotal</span>
                </div>

                <div className="receipt-divider" />

                <div className="d-flex flex-column gap-1">
                  {receipt.items.map((item) => (
                    <div key={item.product_id}>
                      <div className="fw-semibold">{item.name}</div>
                      <div className="d-flex justify-content-between">
                        <span>
                          {formatNumber(item.quantity)} {item.unit} x{" "}
                          {formatRupiah(item.price)}
                        </span>
                        <span>{formatRupiah(item.subtotal)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="receipt-divider" />

                <div className="d-flex justify-content-between">
                  <span>Subtotal</span>
                  <span>{formatRupiah(receipt.subtotal)}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Diskon</span>
                  <span>{formatRupiah(receipt.discount)}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Pajak ({receipt.tax_rate}%)</span>
                  <span>{formatRupiah(receipt.tax)}</span>
                </div>

                <div className="receipt-divider" />

                <div className="d-flex justify-content-between fw-bold">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receipt.grandtotal)}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span>Bayar</span>
                  <span>{formatRupiah(receipt.payment)}</span>
                </div>
                <div className="d-flex justify-content-between fw-bold">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receipt.change)}</span>
                </div>

                <div className="receipt-divider" />
                <div className="text-center mt-2">
                  {isVoid
                    ? "Dokumen transaksi dibatalkan (VOID)"
                    : "Terima kasih telah berbelanja!"}
                </div>
              </div>
            </div>

            <div className="modal-footer no-print">
              <button
                type="button"
                className="btn btn-outline-primary d-flex align-items-center gap-1"
                onClick={() => window.print()}
              >
                <i className="ri-printer-line" />
                <span>Cetak Struk</span>
              </button>
              <button
                type="button"
                className="btn btn-primary d-flex align-items-center gap-1"
                onClick={onNewTransaction}
              >
                <i className="ri-check-line" />
                <span>{closeLabel}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show no-print" />
    </>
  );
}
