"use client";

import { useEffect } from "react";

interface ModalShellProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  size?: "sm" | "md" | "lg";
  children: React.ReactNode;
}

export function ModalShell({
  isOpen,
  title,
  onClose,
  size = "md",
  children,
}: ModalShellProps) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.body.classList.add("modal-open");
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.classList.remove("modal-open");
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const dialogSizeClass =
    size === "sm" ? "modal-sm" : size === "lg" ? "modal-lg" : "";

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        }}
      >
        <div className={`modal-dialog modal-dialog-centered ${dialogSizeClass}`}>
          <div className="modal-content border-0 shadow">
            <div className="modal-header">
              <h2 className="modal-title h6 fw-bold mb-0">{title}</h2>
              <button
                type="button"
                className="btn-close"
                aria-label="Tutup"
                onClick={onClose}
              />
            </div>
            {children}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
