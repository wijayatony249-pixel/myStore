import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { deleteCategory, updateCategory } from "@/lib/services/category.service";
import {
  handleApiError,
  parseJsonBody,
  parsePositiveIntId,
} from "@/lib/utils/api-response";
import { categorySchema } from "@/lib/validations/category";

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
        { error: "ID kategori tidak valid." },
        { status: 400 }
      );
    }

    const body = await parseJsonBody(request);
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data kategori tidak valid." },
        { status: 400 }
      );
    }

    const updated = await updateCategory(id, parsed.data.name);
    return NextResponse.json({
      data: updated,
      message: "Kategori berhasil diperbarui.",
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
        { error: "ID kategori tidak valid." },
        { status: 400 }
      );
    }

    await deleteCategory(id);
    return NextResponse.json({ message: "Kategori berhasil dihapus." });
  } catch (error) {
    return handleApiError(error);
  }
}
