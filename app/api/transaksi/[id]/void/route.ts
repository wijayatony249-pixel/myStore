import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { voidTransaction } from "@/lib/services/transaction.service";
import { handleApiError, parsePositiveIntId } from "@/lib/utils/api-response";
import { revalidatePath } from "next/cache";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN]);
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

    const result = await voidTransaction(id);
    revalidatePath("/dashboard");
    return NextResponse.json({
      data: result,
      message: "Transaksi berhasil dibatalkan. Stok telah dikembalikan.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
