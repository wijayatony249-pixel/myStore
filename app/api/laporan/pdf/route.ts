import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { buildSalesReportPdf } from "@/lib/reports/export-generators";
import { getSalesReportForExport } from "@/lib/services/report.service";
import { extractReportQueryInput } from "@/lib/validations/report";

export async function GET(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN]);
  if (!authResult.authorized) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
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
    const pdfBytes = buildSalesReportPdf(report);
    const filename = `laporan-penjualan-${report.range.startDateStr}-${report.range.endDateStr}.pdf`;

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("PDF export failed:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor laporan PDF. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
