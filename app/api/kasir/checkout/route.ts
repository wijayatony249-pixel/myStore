import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { processCheckout } from "@/lib/services/pos.service";
import { handleApiError, parseJsonBody } from "@/lib/utils/api-response";
import { checkoutSchema } from "@/lib/validations/pos";
import { revalidatePath } from "next/cache";

export async function POST(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN, ROLES.KASIR]);
  if (!authResult.authorized) {
    if (authResult.response.status === 401) {
      return NextResponse.json(
        { error: "Sesi Anda telah berakhir. Silakan login kembali." },
        { status: 401 }
      );
    }
    return authResult.response;
  }

  try {
    const body = await parseJsonBody(request);
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Data transaksi tidak valid.",
        },
        { status: 400 }
      );
    }

    const receipt = await processCheckout(
      authResult.user.userId,
      authResult.user.name,
      parsed.data
    );
    revalidatePath("/dashboard");

    return NextResponse.json(
      {
        data: receipt,
        message: "Transaksi Berhasil",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
