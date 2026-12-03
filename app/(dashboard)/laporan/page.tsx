import { requireAdmin } from "@/lib/auth/guards";
import { getSalesReport } from "@/lib/services/report.service";
import {
  extractReportQueryInput,
  resolveReportRange,
  type ReportPeriod,
} from "@/lib/validations/report";
import { SalesReportClient } from "@/components/laporan/SalesReportClient";

interface LaporanPageProps {
  searchParams: Promise<{
    period?: string;
    startDate?: string;
    endDate?: string;
    page?: string;
  }>;
}

export default async function LaporanPage({ searchParams }: LaporanPageProps) {
  await requireAdmin();

  const params = await searchParams;
  const parsed = extractReportQueryInput({
    period: params.period,
    startDate: params.startDate,
    endDate: params.endDate,
    page: params.page,
  });

  if (!parsed.success) {
    const fallbackRange = resolveReportRange({ period: "today", startDate: undefined, endDate: undefined });
    const period: ReportPeriod =
      params.period === "week" ||
      params.period === "month" ||
      params.period === "custom"
        ? params.period
        : "today";

    return (
      <SalesReportClient
        report={null}
        initialPeriod={period}
        initialStartDate={params.startDate ?? fallbackRange.startDateStr}
        initialEndDate={params.endDate ?? fallbackRange.endDateStr}
        initialError={
          parsed.error.issues[0]?.message ?? "Parameter filter laporan tidak valid."
        }
      />
    );
  }

  const report = await getSalesReport(parsed.data);

  return (
    <SalesReportClient
      report={report}
      initialPeriod={report.range.period}
      initialStartDate={report.range.startDateStr}
      initialEndDate={report.range.endDateStr}
    />
  );
}
