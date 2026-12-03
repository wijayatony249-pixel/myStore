import Link from "next/link";

export default function TransactionNotFound() {
  return (
    <div className="card">
      <div className="card-body text-center py-5">
        <div className="mb-3 text-muted">
          <i className="ri-file-search-line" style={{ fontSize: "3rem" }} />
        </div>
        <h1 className="h5 fw-bold mb-2">Transaksi tidak ditemukan.</h1>
        <p className="text-muted mb-4">
          Data transaksi yang Anda cari tidak tersedia atau tidak valid.
        </p>
        <Link href="/transaksi" className="btn btn-primary">
          <i className="ri-arrow-left-line me-1" />
          Kembali ke Riwayat Transaksi
        </Link>
      </div>
    </div>
  );
}
