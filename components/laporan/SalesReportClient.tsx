"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { SalesReportData } from "@/lib/services/report.service";
import { formatDateTime, formatNumber, formatRupiah } from "@/lib/utils/format";
import {
  reportFilterSchema,
  type ReportPeriod,
} from "@/lib/validations/report";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Pagination } from "@/components/ui/Pagination";

type ReportTab = "transactions" | "product" | "category" | "cashier";

interface SalesReportClientProps {
  report: SalesReportData | null;
  initialPeriod: ReportPeriod;
  initialStartDate: string;
  initialEndDate: string;
  initialError?: string | null;
}

export function SalesReportClient({
  report,
  initialPeriod,
  initialStartDate,
  initialEndDate,
  initialError = null,
}: SalesReportClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [period, setPeriod] = useState<ReportPeriod>(initialPeriod);
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [activeTab, setActiveTab] = useState<ReportTab>("transactions");
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);
  const [exportingType, setExportingType] = useState<
    "pdf" | "xlsx" | "csv" | null
  >(null);

  function buildFilterQuery(nextPage = 1): string {
    const params = new URLSearchParams();
    params.set("period", period);
    if (period === "custom") {
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
    }
    if (nextPage > 1) params.set("page", String(nextPage));
    return params.toString();
  }

  function applyFilters(nextPeriod: ReportPeriod, nextPage = 1) {
    setErrorMessage(null);
    const parsed = reportFilterSchema.safeParse({
      period: nextPeriod,
      startDate: nextPeriod === "custom" ? startDate : undefined,
      endDate: nextPeriod === "custom" ? endDate : undefined,
      page: nextPage,
      pageSize: 10,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Filter periode tidak valid."
      );
      return;
    }

    const params = new URLSearchParams();
    params.set("period", parsed.data.period);
    if (parsed.data.period === "custom") {
      if (parsed.data.startDate) params.set("startDate", parsed.data.startDate);
      if (parsed.data.endDate) params.set("endDate", parsed.data.endDate);
    }
    if (parsed.data.page > 1) params.set("page", String(parsed.data.page));

    startTransition(() => {
      router.push(`/laporan?${params.toString()}`);
    });
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters(period, 1);
  }

  async function handleExport(type: "pdf" | "xlsx" | "csv") {
    setErrorMessage(null);
    const parsed = reportFilterSchema.safeParse({
      period: initialPeriod,
      startDate: initialPeriod === "custom" ? initialStartDate : undefined,
      endDate: initialPeriod === "custom" ? initialEndDate : undefined,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Filter laporan tidak valid."
      );
      return;
    }

    const params = new URLSearchParams();
    params.set("period", parsed.data.period);
    if (parsed.data.period === "custom") {
      if (parsed.data.startDate) params.set("startDate", parsed.data.startDate);
      if (parsed.data.endDate) params.set("endDate", parsed.data.endDate);
    }

    const endpoint =
      type === "pdf"
        ? `/api/laporan/pdf?${params.toString()}`
        : type === "csv"
        ? `/api/laporan/excel?format=csv&${params.toString()}`
        : `/api/laporan/excel?format=xlsx&${params.toString()}`;

    setExportingType(type);
    try {
      const response = await fetch(endpoint);
      if (!response.ok) {
        let message = "Gagal mengekspor laporan. Silakan coba lagi.";
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload.error) message = payload.error;
        } catch {
          // ignore non-JSON body
        }
        setErrorMessage(message);
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filenameMatch = disposition.match(/filename="([^"]+)"/);
      const defaultExt = type === "pdf" ? "pdf" : type === "csv" ? "csv" : "xlsx";
      const filename =
        filenameMatch?.[1] ?? `laporan-penjualan.${defaultExt}`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setErrorMessage("Gagal mengekspor laporan. Silakan coba lagi.");
    } finally {
      setExportingType(null);
    }
  }

  const isEmpty = !report || report.summary.transactionCount === 0;

  return (
    <div className="d-flex flex-column gap-3">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <h1 className="h4 fw-bold mb-1">Laporan Penjualan</h1>
          <p className="text-muted mb-0 small">
            Analisis penjualan berdasarkan periode, produk, kategori, dan kasir.
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-sm btn-outline-danger d-flex align-items-center gap-1"
            onClick={() => handleExport("pdf")}
            disabled={exportingType !== null || Boolean(initialError)}
          >
            <i className="ri-file-pdf-2-line" />
            <span>
              {exportingType === "pdf" ? "Mengekspor..." : "Export PDF"}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-success d-flex align-items-center gap-1"
            onClick={() => handleExport("xlsx")}
            disabled={exportingType !== null || Boolean(initialError)}
          >
            <i className="ri-file-excel-2-line" />
            <span>
              {exportingType === "xlsx" ? "Mengekspor..." : "Export Excel"}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary d-flex align-items-center gap-1"
            onClick={() => handleExport("csv")}
            disabled={exportingType !== null || Boolean(initialError)}
          >
            <i className="ri-file-text-line" />
            <span>
              {exportingType === "csv" ? "Mengekspor..." : "Export CSV"}
            </span>
          </button>
        </div>
      </div>

      <AlertBanner
        type="danger"
        message={errorMessage}
        onDismiss={() => setErrorMessage(null)}
      />

      {/* Filter Periode */}
      <div className="card">
        <div className="card-body">
          <form onSubmit={handleFilterSubmit} className="row g-2 align-items-end">
            <div className="col-12 col-sm-6 col-md-3">
              <label
                htmlFor="reportPeriod"
                className="form-label small fw-medium mb-1"
              >
                Periode
              </label>
              <select
                id="reportPeriod"
                className="form-select form-select-sm"
                value={period}
                onChange={(e) => {
                  const next = e.target.value as ReportPeriod;
                  setPeriod(next);
                  if (next !== "custom") {
                    applyFilters(next, 1);
                  }
                }}
              >
                <option value="today">Hari ini</option>
                <option value="week">Minggu ini</option>
                <option value="month">Bulan ini</option>
                <option value="custom">Rentang kustom</option>
              </select>
            </div>

            <div className="col-6 col-md-3">
              <label
                htmlFor="reportStartDate"
                className="form-label small fw-medium mb-1"
              >
                Tanggal Mulai
              </label>
              <input
                id="reportStartDate"
                type="date"
                className="form-control form-control-sm"
                value={period === "custom" ? startDate : report?.range.startDateStr ?? startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={period !== "custom"}
              />
            </div>

            <div className="col-6 col-md-3">
              <label
                htmlFor="reportEndDate"
                className="form-label small fw-medium mb-1"
              >
                Tanggal Akhir
              </label>
              <input
                id="reportEndDate"
                type="date"
                className="form-control form-control-sm"
                value={period === "custom" ? endDate : report?.range.endDateStr ?? endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={period !== "custom"}
              />
            </div>

            <div className="col-auto">
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={isPending}
              >
                <i className="ri-filter-3-line me-1" />
                Terapkan
              </button>
            </div>
          </form>

          {report && (
            <div className="small text-muted mt-2">
              Periode aktif: <strong>{report.range.periodLabel}</strong> (
              {report.range.startDateStr} s/d {report.range.endDateStr}) &middot;
              Hanya menghitung transaksi berstatus <strong>Selesai</strong>.
            </div>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      {report && (
        <div className="row g-3">
          <div className="col-6 col-lg">
            <div className="card h-100">
              <div className="card-body">
                <div className="small text-muted mb-1">Jumlah Transaksi</div>
                <div className="h5 fw-bold mb-0">
                  {formatNumber(report.summary.transactionCount)}
                </div>
              </div>
            </div>
          </div>

          <div className="col-6 col-lg">
            <div className="card h-100">
              <div className="card-body">
                <div className="small text-muted mb-1">Subtotal</div>
                <div className="h5 fw-bold mb-0">
                  {formatRupiah(report.summary.subtotal)}
                </div>
              </div>
            </div>
          </div>

          <div className="col-6 col-lg">
            <div className="card h-100">
              <div className="card-body">
                <div className="small text-muted mb-1">Diskon</div>
                <div className="h5 fw-bold text-warning-emphasis mb-0">
                  {formatRupiah(report.summary.discount)}
                </div>
              </div>
            </div>
          </div>

          <div className="col-6 col-lg">
            <div className="card h-100">
              <div className="card-body">
                <div className="small text-muted mb-1">Pajak</div>
                <div className="h5 fw-bold mb-0">
                  {formatRupiah(report.summary.tax)}
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg">
            <div className="card h-100 border-primary border-opacity-25">
              <div className="card-body">
                <div className="small text-muted mb-1">Grandtotal</div>
                <div className="h5 fw-bold text-primary mb-0">
                  {formatRupiah(report.summary.grandtotal)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs & Tables */}
      {report && (
        <div className="card">
          <div className="card-header">
            <ul className="nav nav-tabs card-header-tabs">
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link ${
                    activeTab === "transactions" ? "active fw-semibold" : ""
                  }`}
                  onClick={() => setActiveTab("transactions")}
                >
                  Ringkasan Transaksi
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link ${
                    activeTab === "product" ? "active fw-semibold" : ""
                  }`}
                  onClick={() => setActiveTab("product")}
                >
                  Per Produk
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link ${
                    activeTab === "category" ? "active fw-semibold" : ""
                  }`}
                  onClick={() => setActiveTab("category")}
                >
                  Per Kategori
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link ${
                    activeTab === "cashier" ? "active fw-semibold" : ""
                  }`}
                  onClick={() => setActiveTab("cashier")}
                >
                  Per Kasir
                </button>
              </li>
            </ul>
          </div>

          <div className="card-body">
            {isPending ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary mb-2" role="status" />
                <div className="text-muted small">Memuat data laporan...</div>
              </div>
            ) : isEmpty ? (
              <div className="text-center py-5 text-muted">
                <i className="ri-bar-chart-box-line fs-1 d-block mb-2 opacity-50" />
                <div className="fw-medium">
                  Belum ada data penjualan pada periode ini.
                </div>
              </div>
            ) : activeTab === "transactions" ? (
              <>
                <div className="table-responsive">
                  <table className="table table-hover align-middle mb-0">
                    <thead>
                      <tr>
                        <th style={{ width: 55 }}>No</th>
                        <th>Invoice</th>
                        <th>Tanggal</th>
                        <th>Kasir</th>
                        <th>Subtotal</th>
                        <th>Diskon</th>
                        <th>Pajak</th>
                        <th>Grandtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.transactions.items.map((row, idx) => {
                        const rowNumber =
                          (report.transactions.page - 1) *
                            report.transactions.pageSize +
                          idx +
                          1;
                        return (
                          <tr key={row.id}>
                            <td>{rowNumber}</td>
                            <td>
                              <code className="text-primary fw-semibold">
                                {row.invoice_number}
                              </code>
                            </td>
                            <td className="text-muted small text-nowrap">
                              {formatDateTime(row.transaction_date)}
                            </td>
                            <td>{row.cashier_name}</td>
                            <td className="text-nowrap">
                              {formatRupiah(row.subtotal)}
                            </td>
                            <td className="text-nowrap">
                              {formatRupiah(row.discount)}
                            </td>
                            <td className="text-nowrap">
                              {formatRupiah(row.tax)}
                            </td>
                            <td className="fw-bold text-nowrap">
                              {formatRupiah(row.grandtotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  currentPage={report.transactions.page}
                  totalPages={report.transactions.totalPages}
                  totalItems={report.transactions.totalItems}
                  pageSize={report.transactions.pageSize}
                  onPageChange={(nextPage) => {
                    const q = buildFilterQuery(nextPage);
                    startTransition(() => {
                      router.push(`/laporan?${q}`);
                    });
                  }}
                  disabled={isPending}
                />
              </>
            ) : activeTab === "product" ? (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: 55 }}>No</th>
                      <th>Kode Produk</th>
                      <th>Produk</th>
                      <th>Kategori</th>
                      <th>Qty Terjual</th>
                      <th className="text-end">Omzet</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byProduct.map((row, idx) => (
                      <tr key={row.product_id}>
                        <td>{idx + 1}</td>
                        <td>
                          <code className="text-primary fw-semibold">
                            {row.code}
                          </code>
                        </td>
                        <td className="fw-medium">{row.name}</td>
                        <td>{row.category_name}</td>
                        <td className="fw-semibold">
                          {formatNumber(row.qty_sold)}
                        </td>
                        <td className="text-end fw-bold text-nowrap">
                          {formatRupiah(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : activeTab === "category" ? (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: 55 }}>No</th>
                      <th>Kategori</th>
                      <th>Qty Terjual</th>
                      <th className="text-end">Omzet</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byCategory.map((row, idx) => (
                      <tr key={row.category_id}>
                        <td>{idx + 1}</td>
                        <td className="fw-medium">{row.category_name}</td>
                        <td className="fw-semibold">
                          {formatNumber(row.qty_sold)}
                        </td>
                        <td className="text-end fw-bold text-nowrap">
                          {formatRupiah(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: 55 }}>No</th>
                      <th>Kasir</th>
                      <th>Jumlah Transaksi</th>
                      <th>Total Subtotal</th>
                      <th>Total Diskon</th>
                      <th>Total Pajak</th>
                      <th className="text-end">Total Grandtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.byCashier.map((row, idx) => (
                      <tr key={row.user_id}>
                        <td>{idx + 1}</td>
                        <td>
                          <div className="fw-medium">{row.name}</div>
                          <small className="text-muted">@{row.username}</small>
                        </td>
                        <td className="fw-semibold">
                          {formatNumber(row.transaction_count)}
                        </td>
                        <td className="text-nowrap">
                          {formatRupiah(row.subtotal)}
                        </td>
                        <td className="text-nowrap">
                          {formatRupiah(row.discount)}
                        </td>
                        <td className="text-nowrap">
                          {formatRupiah(row.tax)}
                        </td>
                        <td className="text-end fw-bold text-nowrap">
                          {formatRupiah(row.grandtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
