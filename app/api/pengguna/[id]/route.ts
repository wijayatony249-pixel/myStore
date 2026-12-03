import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { deleteUser, updateUser } from "@/lib/services/user.service";
import {
  handleApiError,
  parseJsonBody,
  parsePositiveIntId,
} from "@/lib/utils/api-response";
import { updateUserSchema } from "@/lib/validations/user";

export async function PUT(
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
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid." },
        { status: 400 }
      );
    }

    const updated = await updateUser(id, parsed.data);
    return NextResponse.json({
      data: updated,
      message: "Pengguna berhasil diperbarui.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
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
        { error: "ID pengguna tidak valid." },
        { status: 400 }
      );
    }

    await deleteUser(id);
    return NextResponse.json({ message: "Pengguna berhasil dihapus." });
  } catch (error) {
    return handleApiError(error);
  }
}
