import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center p-4 bg-light">
      <div className="card border-0 shadow-sm text-center p-4 p-md-5" style={{ maxWidth: 460 }}>
        <div className="mb-3 text-danger">
          <i className="ri-shield-keyhole-line" style={{ fontSize: "3.5rem" }} />
        </div>
        <h1 className="h3 fw-bold mb-2">403 — Akses Ditolak</h1>
        <p className="text-muted mb-4">
          Anda tidak memiliki izin untuk mengakses halaman ini. Fitur ini hanya
          tersedia untuk Administrator.
        </p>
        <div>
          <Link href="/dashboard" className="btn btn-primary">
            <i className="ri-arrow-left-line me-1" />
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
