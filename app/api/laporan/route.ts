import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { getSalesReport } from "@/lib/services/report.service";
import { handleApiError } from "@/lib/utils/api-response";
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
      page: searchParams.get("page"),
      pageSize: searchParams.get("pageSize"),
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

    const report = await getSalesReport(parsed.data);
    return NextResponse.json(report);
  } catch (error) {
    return handleApiError(error);
  }
}
