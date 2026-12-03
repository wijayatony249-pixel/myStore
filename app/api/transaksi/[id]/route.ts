import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { getTransactionDetailForUser } from "@/lib/services/transaction.service";
import { handleApiError, parsePositiveIntId } from "@/lib/utils/api-response";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN, ROLES.KASIR]);
  if (!authResult.authorized) return authResult.response;

  try {
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    if (!id) {
      return NextResponse.json(
        { error: "ID transaksi tidak valid." },
        { status: 400 }
      );
    }

    const detail = await getTransactionDetailForUser({
      transactionId: id,
      currentUserId: authResult.user.userId,
      currentUserRole: authResult.user.role,
    });

    return NextResponse.json({ data: detail });
  } catch (error) {
    return handleApiError(error);
  }
}
