import Link from "next/link";

export default function TransactionForbidden() {
  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body text-center py-5">
        <div className="mb-3 text-danger">
          <i className="ri-shield-keyhole-line" style={{ fontSize: "3.5rem" }} />
        </div>
        <h1 className="h4 fw-bold mb-2">403 — Akses Ditolak</h1>
        <p className="text-muted mb-4 mx-auto" style={{ maxWidth: 460 }}>
          Anda tidak memiliki akses ke transaksi ini.
        </p>
        <Link href="/transaksi" className="btn btn-primary">
          <i className="ri-arrow-left-line me-1" />
          Kembali ke Riwayat Transaksi
        </Link>
      </div>
    </div>
  );
}
