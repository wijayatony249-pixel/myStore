import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import {
  getOwnProfile,
  updateOwnProfile,
} from "@/lib/services/user.service";
import { handleApiError, parseJsonBody } from "@/lib/utils/api-response";
import { updateOwnProfileSchema } from "@/lib/validations/user";
import { revalidatePath } from "next/cache";

export async function GET() {
  const authResult = await authorizeApiRequest([ROLES.ADMIN, ROLES.KASIR]);
  if (!authResult.authorized) return authResult.response;

  try {
    const profile = await getOwnProfile(authResult.user.userId);
    return NextResponse.json({ data: profile });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN, ROLES.KASIR]);
  if (!authResult.authorized) return authResult.response;

  try {
    const body = await parseJsonBody(request);
    const parsed = updateOwnProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Data profil tidak valid.",
        },
        { status: 400 }
      );
    }

    const profile = await updateOwnProfile(
      authResult.user.userId,
      parsed.data
    );
    revalidatePath("/profil");
    revalidatePath("/dashboard");
    return NextResponse.json({
      data: profile,
      message: "Profil berhasil diperbarui.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
