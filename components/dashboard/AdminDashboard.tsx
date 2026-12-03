"use client";

import Link from "next/link";
import { useState } from "react";
import { SalesChart } from "@/components/dashboard/SalesChart";
import type { AdminDashboardData } from "@/lib/services/dashboard.service";
import { formatNumber, formatRupiah } from "@/lib/utils/format";

interface AdminDashboardProps {
  data: AdminDashboardData;
  userName: string;
}

export function AdminDashboard({ data, userName }: AdminDashboardProps) {
  const [period, setPeriod] = useState<7 | 30>(30);
  const chartData = period === 7 ? data.chart7 : data.chart30;

  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <h1 className="h4 fw-bold mb-1">Dashboard</h1>
        <p className="text-muted mb-0">
          Selamat datang, <span className="fw-semibold">{userName}</span> - Admin
        </p>
      </div>

      <div className="row g-3">
        <SummaryCard
          label="Penjualan Hari Ini"
          value={formatRupiah(data.todaySales)}
          icon="ri-money-dollar-circle-line"
          iconClass="text-success"
          iconBg="bg-success-subtle"
        />
        <SummaryCard
          label="Transaksi Hari Ini"
          value={formatNumber(data.todayTransactionCount)}
          suffix="transaksi"
          icon="ri-shopping-cart-line"
          iconClass="text-primary"
          iconBg="bg-primary-subtle"
        />
        <SummaryCard
          label="Total Produk"
          value={formatNumber(data.totalActiveProducts)}
          suffix="produk aktif"
          icon="ri-box-3-line"
          iconClass="text-info"
          iconBg="bg-info-subtle"
        />
        <SummaryCard
          label="Stok Menipis"
          value={formatNumber(data.lowStockCount)}
          suffix="produk"
          icon="ri-alert-line"
          iconClass="text-warning"
          iconBg="bg-warning-subtle"
        />
      </div>

      {data.todayTransactionCount === 0 ? (
        <div className="alert alert-light border d-flex flex-wrap align-items-center justify-content-between gap-2 mb-0">
          <span>
            <i className="ri-information-line me-2" />
            Belum ada transaksi hari ini.
          </span>
          <Link href="/kasir" className="btn btn-primary btn-sm">
            Mulai Transaksi
          </Link>
        </div>
      ) : null}

      <div className="card border-0 shadow-sm">
        <div className="card-header bg-transparent d-flex flex-wrap align-items-center justify-content-between gap-2">
          <h2 className="h6 fw-bold mb-0">Penjualan</h2>
          <div className="btn-group btn-group-sm" aria-label="Periode penjualan">
            <button
              type="button"
              className={`btn ${period === 7 ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => setPeriod(7)}
            >
              7 Hari
            </button>
            <button
              type="button"
              className={`btn ${period === 30 ? "btn-primary" : "btn-outline-primary"}`}
              onClick={() => setPeriod(30)}
            >
              30 Hari
            </button>
          </div>
        </div>
        <div className="card-body">
          {chartData.every((point) => point.total === 0) ? (
            <div className="text-center py-5 text-muted">
              <i className="ri-line-chart-line fs-1 d-block mb-2" />
              Belum ada data penjualan pada periode ini.
            </div>
          ) : (
            <SalesChart data={chartData} label={`Penjualan ${period} Hari`} />
          )}
        </div>
      </div>

      <div className="row g-3">
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent">
              <h2 className="h6 fw-bold mb-0">5 Produk Terlaris</h2>
            </div>
            <div className="card-body p-0">
              {data.topProducts.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  Belum ada data produk terlaris.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="text-center" style={{ width: 70 }}>Rank</th>
                        <th>Produk</th>
                        <th className="text-end">Qty Terjual</th>
                        <th className="text-end">Omzet</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.topProducts.map((product, index) => (
                        <tr key={product.productId}>
                          <td className="text-center">{index + 1}</td>
                          <td>
                            <div className="fw-semibold">{product.productName}</div>
                            <div className="text-muted small">{product.productCode}</div>
                          </td>
                          <td className="text-end">
                            {formatNumber(product.totalQty)} {product.unit}
                          </td>
                          <td className="text-end">{formatRupiah(product.totalRevenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-header bg-transparent d-flex align-items-center justify-content-between">
              <h2 className="h6 fw-bold mb-0">Produk Stok Menipis</h2>
              <Link href="/produk" className="small text-decoration-none">
                Lihat Semua Produk
              </Link>
            </div>
            <div className="card-body p-0">
              {data.lowStockProducts.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  Semua stok dalam kondisi aman.
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Produk</th>
                        <th>Kode</th>
                        <th className="text-end">Stok</th>
                        <th>Satuan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.lowStockProducts.map((product) => (
                        <tr key={product.id}>
                          <td>{product.name}</td>
                          <td>{product.code}</td>
                          <td className="text-end">{formatNumber(product.stock)}</td>
                          <td>{product.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SummaryCardProps {
  label: string;
  value: string;
  suffix?: string;
  icon: string;
  iconClass: string;
  iconBg: string;
}

function SummaryCard({
  label,
  value,
  suffix,
  icon,
  iconClass,
  iconBg,
}: SummaryCardProps) {
  return (
    <div className="col-sm-6 col-xl-3">
      <div className="card h-100 border-0 shadow-sm">
        <div className="card-body">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span className="text-muted small fw-medium">{label}</span>
            <span
              className={`rounded-circle d-flex align-items-center justify-content-center ${iconBg}`}
              style={{ width: 40, height: 40 }}
            >
              <i className={`${icon} ${iconClass} fs-5`} />
            </span>
          </div>
          <div className="h3 fw-bold mb-0">{value}</div>
          {suffix ? <div className="text-muted small">{suffix}</div> : null}
        </div>
      </div>
    </div>
  );
}
