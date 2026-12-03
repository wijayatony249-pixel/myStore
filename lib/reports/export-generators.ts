import ExcelJS from "exceljs";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { SalesReportExportData } from "@/lib/services/report.service";
import { formatDateTime, formatNumber, formatRupiah } from "@/lib/utils/format";

function getNextTableY(doc: jsPDF, fallbackY: number): number {
  const internalDoc = doc as unknown as {
    lastAutoTable?: { finalY?: number };
  };
  return (internalDoc.lastAutoTable?.finalY ?? fallbackY) + 8;
}

export function buildSalesReportPdf(report: SalesReportExportData): Uint8Array {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  doc.setFontSize(16);
  doc.text("Laporan Penjualan — myStore POS", 14, 16);

  doc.setFontSize(10);
  doc.text(
    `Periode: ${report.range.periodLabel} (${report.range.startDateStr} s/d ${report.range.endDateStr})`,
    14,
    23
  );
  doc.text(`Waktu Generate: ${formatDateTime(report.generatedAt)}`, 14, 28);

  // Ringkasan
  autoTable(doc, {
    startY: 34,
    head: [["Ringkasan", "Nilai"]],
    body: [
      ["Jumlah Transaksi", formatNumber(report.summary.transactionCount)],
      ["Total Subtotal", formatRupiah(report.summary.subtotal)],
      ["Total Diskon", formatRupiah(report.summary.discount)],
      ["Total Pajak", formatRupiah(report.summary.tax)],
      ["Total Grandtotal", formatRupiah(report.summary.grandtotal)],
    ],
    theme: "grid",
    headStyles: { fillColor: [64, 81, 137] },
  });

  // Per Produk
  let cursorY = getNextTableY(doc, 70);
  doc.setFontSize(11);
  doc.text("Penjualan per Produk", 14, cursorY);
  autoTable(doc, {
    startY: cursorY + 3,
    head: [["Kode", "Produk", "Kategori", "Qty Terjual", "Omzet"]],
    body:
      report.byProduct.length > 0
        ? report.byProduct.map((p) => [
            p.code,
            p.name,
            p.category_name,
            formatNumber(p.qty_sold),
            formatRupiah(p.revenue),
          ])
        : [["-", "Belum ada data penjualan pada periode ini.", "-", "0", "Rp 0"]],
    theme: "grid",
    headStyles: { fillColor: [64, 81, 137] },
  });

  // Per Kategori
  cursorY = getNextTableY(doc, cursorY + 25);
  doc.setFontSize(11);
  doc.text("Penjualan per Kategori", 14, cursorY);
  autoTable(doc, {
    startY: cursorY + 3,
    head: [["Kategori", "Qty Terjual", "Omzet"]],
    body:
      report.byCategory.length > 0
        ? report.byCategory.map((c) => [
            c.category_name,
            formatNumber(c.qty_sold),
            formatRupiah(c.revenue),
          ])
        : [["Belum ada data penjualan pada periode ini.", "0", "Rp 0"]],
    theme: "grid",
    headStyles: { fillColor: [64, 81, 137] },
  });

  // Per Kasir
  cursorY = getNextTableY(doc, cursorY + 25);
  doc.setFontSize(11);
  doc.text("Penjualan per Kasir", 14, cursorY);
  autoTable(doc, {
    startY: cursorY + 3,
    head: [
      ["Kasir", "Jml Transaksi", "Subtotal", "Diskon", "Pajak", "Grandtotal"],
    ],
    body:
      report.byCashier.length > 0
        ? report.byCashier.map((k) => [
            `${k.name} (@${k.username})`,
            formatNumber(k.transaction_count),
            formatRupiah(k.subtotal),
            formatRupiah(k.discount),
            formatRupiah(k.tax),
            formatRupiah(k.grandtotal),
          ])
        : [
            [
              "Belum ada data penjualan pada periode ini.",
              "0",
              "Rp 0",
              "Rp 0",
              "Rp 0",
              "Rp 0",
            ],
          ],
    theme: "grid",
    headStyles: { fillColor: [64, 81, 137] },
  });

  const arrayBuffer = doc.output("arraybuffer");
  return new Uint8Array(arrayBuffer);
}

export async function buildSalesReportExcelBuffer(
  report: SalesReportExportData
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "myStore POS";
  workbook.created = new Date();

  // Sheet 1 — Ringkasan
  const summarySheet = workbook.addWorksheet("Ringkasan");
  summarySheet.columns = [
    { header: "Keterangan", key: "label", width: 28 },
    { header: "Nilai", key: "value", width: 32 },
  ];
  summarySheet.addRows([
    {
      label: "Periode",
      value: `${report.range.periodLabel} (${report.range.startDateStr} s/d ${report.range.endDateStr})`,
    },
    { label: "Waktu Generate", value: formatDateTime(report.generatedAt) },
    { label: "Jumlah Transaksi", value: report.summary.transactionCount },
    { label: "Subtotal", value: report.summary.subtotal },
    { label: "Diskon", value: report.summary.discount },
    { label: "Pajak", value: report.summary.tax },
    { label: "Grandtotal", value: report.summary.grandtotal },
  ]);

  // Sheet 2 — Produk
  const productSheet = workbook.addWorksheet("Produk");
  productSheet.columns = [
    { header: "Kode", key: "code", width: 18 },
    { header: "Produk", key: "name", width: 32 },
    { header: "Kategori", key: "category", width: 24 },
    { header: "Qty Terjual", key: "qty", width: 16 },
    { header: "Omzet", key: "revenue", width: 20 },
  ];
  for (const row of report.byProduct) {
    productSheet.addRow({
      code: row.code,
      name: row.name,
      category: row.category_name,
      qty: row.qty_sold,
      revenue: row.revenue,
    });
  }

  // Sheet 3 — Kategori
  const categorySheet = workbook.addWorksheet("Kategori");
  categorySheet.columns = [
    { header: "Kategori", key: "category", width: 28 },
    { header: "Qty Terjual", key: "qty", width: 16 },
    { header: "Omzet", key: "revenue", width: 20 },
  ];
  for (const row of report.byCategory) {
    categorySheet.addRow({
      category: row.category_name,
      qty: row.qty_sold,
      revenue: row.revenue,
    });
  }

  // Sheet 4 — Kasir
  const cashierSheet = workbook.addWorksheet("Kasir");
  cashierSheet.columns = [
    { header: "Kasir", key: "name", width: 28 },
    { header: "Username", key: "username", width: 20 },
    { header: "Jumlah Transaksi", key: "count", width: 18 },
    { header: "Subtotal", key: "subtotal", width: 18 },
    { header: "Diskon", key: "discount", width: 18 },
    { header: "Pajak", key: "tax", width: 18 },
    { header: "Grandtotal", key: "grandtotal", width: 20 },
  ];
  for (const row of report.byCashier) {
    cashierSheet.addRow({
      name: row.name,
      username: row.username,
      count: row.transaction_count,
      subtotal: row.subtotal,
      discount: row.discount,
      tax: row.tax,
      grandtotal: row.grandtotal,
    });
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(rawBuffer);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function csvRow(cells: Array<string | number>): string {
  return cells.map(escapeCsvCell).join(",");
}

export function buildSalesReportCsv(report: SalesReportExportData): string {
  const lines: string[] = [];

  lines.push(csvRow(["RINGKASAN LAPORAN PENJUALAN"]));
  lines.push(
    csvRow([
      "Periode",
      `${report.range.periodLabel} (${report.range.startDateStr} s/d ${report.range.endDateStr})`,
    ])
  );
  lines.push(csvRow(["Waktu Generate", formatDateTime(report.generatedAt)]));
  lines.push(csvRow(["Jumlah Transaksi", report.summary.transactionCount]));
  lines.push(csvRow(["Subtotal", report.summary.subtotal]));
  lines.push(csvRow(["Diskon", report.summary.discount]));
  lines.push(csvRow(["Pajak", report.summary.tax]));
  lines.push(csvRow(["Grandtotal", report.summary.grandtotal]));
  lines.push("");

  lines.push(csvRow(["PENJUALAN PER PRODUK"]));
  lines.push(csvRow(["Kode", "Produk", "Kategori", "Qty Terjual", "Omzet"]));
  for (const row of report.byProduct) {
    lines.push(
      csvRow([
        row.code,
        row.name,
        row.category_name,
        row.qty_sold,
        row.revenue,
      ])
    );
  }
  lines.push("");

  lines.push(csvRow(["PENJUALAN PER KATEGORI"]));
  lines.push(csvRow(["Kategori", "Qty Terjual", "Omzet"]));
  for (const row of report.byCategory) {
    lines.push(csvRow([row.category_name, row.qty_sold, row.revenue]));
  }
  lines.push("");

  lines.push(csvRow(["PENJUALAN PER KASIR"]));
  lines.push(
    csvRow([
      "Kasir",
      "Username",
      "Jumlah Transaksi",
      "Subtotal",
      "Diskon",
      "Pajak",
      "Grandtotal",
    ])
  );
  for (const row of report.byCashier) {
    lines.push(
      csvRow([
        row.name,
        row.username,
        row.transaction_count,
        row.subtotal,
        row.discount,
        row.tax,
        row.grandtotal,
      ])
    );
  }

  return `\uFEFF${lines.join("\r\n")}`;
}
