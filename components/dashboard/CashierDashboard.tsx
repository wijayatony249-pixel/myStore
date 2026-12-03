import Link from "next/link";
import type { CashierDashboardData } from "@/lib/services/dashboard.service";
import { formatRupiah } from "@/lib/utils/format";
import type { AuthenticatedUser } from "@/lib/auth/guards";

interface CashierDashboardProps {
  data: CashierDashboardData;
  user: AuthenticatedUser;
}

export function CashierDashboard({ data, user }: CashierDashboardProps) {
  return (
    <div className="d-flex flex-column gap-4">
      {/* Header */}
      <div>
        <h1 className="h4 fw-bold mb-1">Dashboard</h1>
        <p className="text-muted mb-0">
          Selamat datang,{" "}
          <span className="fw-semibold">{user.name}</span> — Kasir
        </p>
      </div>

      {/* Summary Cards */}
      <div className="row g-3">
        <div className="col-sm-6">
          <div className="card h-100 border-0 shadow-sm">
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="text-muted small fw-medium">
                  Transaksi Saya Hari Ini
                </span>
                <span
                  className="rounded-circle d-flex align-items-center justify-content-center bg-primary-subtle"
                  style={{ width: 40, height: 40 }}
                >
                  <i className="ri-shopping-cart-line text-primary fs-5" />
                </span>
              </div>
              <div className="h3 fw-bold mb-0">
                {data.todayTransactionCount}
              </div>
              <div className="text-muted small">transaksi</div>
            </div>
          </div>
        </div>

        <div className="col-sm-6">
          <div className="card h-100 border-0 shadow-sm">
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <span className="text-muted small fw-medium">
                  Penjualan Saya Hari Ini
                </span>
                <span
                  className="rounded-circle d-flex align-items-center justify-content-center bg-success-subtle"
                  style={{ width: 40, height: 40 }}
                >
                  <i className="ri-money-dollar-circle-line text-success fs-5" />
                </span>
              </div>
              <div className="h3 fw-bold mb-0 text-success">
                {formatRupiah(data.todaySales)}
              </div>
              <div className="text-muted small">total penjualan</div>
            </div>
          </div>
        </div>
      </div>

      {/* Shortcut to Kasir */}
      <div className="card border-0 shadow-sm">
        <div className="card-body d-flex flex-wrap align-items-center gap-3">
          <span
            className="rounded-circle d-flex align-items-center justify-content-center bg-primary flex-shrink-0"
            style={{ width: 52, height: 52 }}
          >
            <i className="ri-store-2-line text-white fs-4" />
          </span>
          <div className="flex-grow-1">
            <div className="fw-semibold">Mulai Transaksi</div>
            <div className="text-muted small">
              Buka halaman kasir untuk melayani pelanggan
            </div>
          </div>
          <Link href="/kasir" className="btn btn-primary btn-sm flex-shrink-0">
            <i className="ri-arrow-right-line me-1" />
            Buka Kasir
          </Link>
        </div>
      </div>

      <div>
        <Link href="/transaksi" className="btn btn-outline-primary">
          <i className="ri-history-line me-1" />
          Riwayat Transaksi
        </Link>
      </div>

      {data.todayTransactionCount === 0 && (
        <div className="text-center py-4 text-muted">
          <i className="ri-moon-line fs-1 d-block mb-2 opacity-50" />
          <p className="mb-0">Belum ada transaksi hari ini.</p>
          <p className="small">Mulai transaksi dari halaman Kasir.</p>
        </div>
      )}
    </div>
  );
}
