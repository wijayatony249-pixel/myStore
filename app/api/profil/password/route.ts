import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { changeOwnPassword } from "@/lib/services/user.service";
import { handleApiError, parseJsonBody } from "@/lib/utils/api-response";
import { changeOwnPasswordSchema } from "@/lib/validations/user";

export async function PUT(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN, ROLES.KASIR]);
  if (!authResult.authorized) return authResult.response;

  try {
    const body = await parseJsonBody(request);
    const parsed = changeOwnPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Data password tidak valid.",
        },
        { status: 400 }
      );
    }

    await changeOwnPassword(authResult.user.userId, parsed.data);
    return NextResponse.json({
      message: "Password berhasil diperbarui.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
