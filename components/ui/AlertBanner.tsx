"use client";

interface AlertBannerProps {
  type: "success" | "danger";
  message: string | null;
  onDismiss: () => void;
}

export function AlertBanner({ type, message, onDismiss }: AlertBannerProps) {
  if (!message) return null;

  const iconClass =
    type === "success" ? "ri-checkbox-circle-line" : "ri-error-warning-line";

  return (
    <div
      className={`alert alert-${type} alert-dismissible fade show d-flex align-items-center gap-2`}
      role="alert"
    >
      <i className={`${iconClass} fs-5`} />
      <span className="flex-grow-1">{message}</span>
      <button
        type="button"
        className="btn-close"
        aria-label="Tutup"
        onClick={onDismiss}
      />
    </div>
  );
}
