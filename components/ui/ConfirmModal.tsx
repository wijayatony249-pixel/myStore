"use client";

import { ModalShell } from "./ModalShell";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmVariant?: "danger" | "primary" | "warning";
  isLoading?: boolean;
  errorMessage?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = "Hapus",
  confirmVariant = "danger",
  isLoading = false,
  errorMessage = null,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  return (
    <ModalShell isOpen={isOpen} title={title} onClose={onClose} size="sm">
      <div className="modal-body">
        {errorMessage && (
          <div className="alert alert-danger py-2 small mb-3" role="alert">
            <i className="ri-error-warning-line me-1" />
            {errorMessage}
          </div>
        )}
        <p className="mb-0 text-secondary">{message}</p>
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
          className={`btn btn-${confirmVariant}`}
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
            confirmLabel
          )}
        </button>
      </div>
    </ModalShell>
  );
}
