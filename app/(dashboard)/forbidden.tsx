import Link from "next/link";

export default function DashboardForbiddenPage() {
  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body text-center py-5">
        <div className="mb-3 text-danger">
          <i className="ri-shield-keyhole-line" style={{ fontSize: "3.5rem" }} />
        </div>
        <h1 className="h4 fw-bold mb-2">403 — Akses Ditolak</h1>
        <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 460 }}>
          Anda tidak memiliki izin untuk mengakses halaman atau data ini.
        </p>
        <Link href="/dashboard" className="btn btn-primary">
          <i className="ri-arrow-left-line me-1" />
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
