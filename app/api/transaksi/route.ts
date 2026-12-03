import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { listTransactions } from "@/lib/services/transaction.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN, ROLES.KASIR]);
  if (!authResult.authorized) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? "";
    const dateFrom = searchParams.get("from") ?? undefined;
    const dateTo = searchParams.get("to") ?? undefined;
    const cashierId = Number(searchParams.get("cashier") ?? "0") || undefined;
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(searchParams.get("limit") ?? "10") || 10;

    const result = await listTransactions({
      currentUserId: authResult.user.userId,
      currentUserRole: authResult.user.role,
      search,
      dateFrom,
      dateTo,
      cashierId,
      page,
      pageSize,
    });

    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
