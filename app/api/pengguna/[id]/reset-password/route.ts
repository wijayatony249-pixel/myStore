import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { resetUserPassword } from "@/lib/services/user.service";
import {
  handleApiError,
  parseJsonBody,
  parsePositiveIntId,
} from "@/lib/utils/api-response";
import { resetPasswordSchema } from "@/lib/validations/user";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN]);
  if (!authResult.authorized) return authResult.response;

  try {
    const { id: rawId } = await context.params;
    const id = parsePositiveIntId(rawId);
    if (!id) {
      return NextResponse.json(
        { error: "ID pengguna tidak valid." },
        { status: 400 }
      );
    }

    const body = await parseJsonBody(request);
    const parsed = resetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Password baru tidak valid." },
        { status: 400 }
      );
    }

    await resetUserPassword(id, parsed.data.password);
    return NextResponse.json({ message: "Password berhasil direset." });
  } catch (error) {
    return handleApiError(error);
  }
}
