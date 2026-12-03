import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import {
  buildSalesReportCsv,
  buildSalesReportExcelBuffer,
} from "@/lib/reports/export-generators";
import { getSalesReportForExport } from "@/lib/services/report.service";
import { extractReportQueryInput } from "@/lib/validations/report";

export async function GET(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN]);
  if (!authResult.authorized) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const exportFormat =
      searchParams.get("format") === "csv" ? "csv" : "xlsx";

    const parsed = extractReportQueryInput({
      period: searchParams.get("period"),
      startDate: searchParams.get("startDate"),
      endDate: searchParams.get("endDate"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Parameter laporan tidak valid.",
        },
        { status: 400 }
      );
    }

    const report = await getSalesReportForExport(parsed.data);

    if (exportFormat === "csv") {
      const csvContent = buildSalesReportCsv(report);
      const filename = `laporan-penjualan-${report.range.startDateStr}-${report.range.endDateStr}.csv`;
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    const excelBuffer = await buildSalesReportExcelBuffer(report);
    const filename = `laporan-penjualan-${report.range.startDateStr}-${report.range.endDateStr}.xlsx`;
    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Excel/CSV export failed:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor laporan Excel/CSV. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
