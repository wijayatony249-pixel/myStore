"use client";

import { formatRupiah } from "@/lib/utils/format";
import { ModalShell } from "@/components/ui/ModalShell";

export interface VoidTargetInfo {
  id: number;
  invoice_number: string;
  grandtotal: number;
  cashier_name: string;
}

interface VoidConfirmModalProps {
  target: VoidTargetInfo | null;
  isLoading: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function VoidConfirmModal({
  target,
  isLoading,
  errorMessage,
  onConfirm,
  onClose,
}: VoidConfirmModalProps) {
  return (
    <ModalShell
      isOpen={Boolean(target)}
      title="Void Transaksi"
      onClose={() => !isLoading && onClose()}
    >
      <div className="modal-body">
        {errorMessage && (
          <div className="alert alert-danger py-2 small mb-3" role="alert">
            <i className="ri-error-warning-line me-1" />
            {errorMessage}
          </div>
        )}

        {target && (
          <div className="d-flex flex-column gap-3">
            <div className="bg-light rounded p-3">
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Invoice</span>
                <span className="fw-bold">{target.invoice_number}</span>
              </div>
              <div className="d-flex justify-content-between mb-1">
                <span className="text-muted">Total</span>
                <span className="fw-bold text-primary">
                  {formatRupiah(target.grandtotal)}
                </span>
              </div>
              <div className="d-flex justify-content-between">
                <span className="text-muted">Kasir</span>
                <span className="fw-semibold">{target.cashier_name}</span>
              </div>
            </div>

            <div className="alert alert-warning mb-0 small d-flex align-items-start gap-2">
              <i className="ri-alert-line fs-5" />
              <div>
                Yakin ingin membatalkan transaksi{" "}
                <strong>{target.invoice_number}</strong>? Transaksi akan
                ditandai sebagai <strong>VOID</strong> (tidak dihapus) dan stok
                produk akan dikembalikan.
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="modal-footer">
        <button
          type="button"
          className="btn btn-light border"
          onClick={onClose}
          disabled={isLoading}
        >
          Batal
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={onConfirm}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden="true"
              />
              Memproses...
            </>
          ) : (
            "Void Transaksi"
          )}
        </button>
      </div>
    </ModalShell>
  );
}
