import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { createProduct, listProducts } from "@/lib/services/product.service";
import { handleApiError, parseJsonBody } from "@/lib/utils/api-response";
import { productSchema } from "@/lib/validations/product";

export async function GET(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN]);
  if (!authResult.authorized) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? "";
    const categoryId = Number(searchParams.get("category") ?? "0") || undefined;
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(searchParams.get("pageSize") ?? "10") || 10;

    const result = await listProducts({ search, categoryId, page, pageSize });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN]);
  if (!authResult.authorized) return authResult.response;

  try {
    const body = await parseJsonBody(request);
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data produk tidak valid." },
        { status: 400 }
      );
    }

    const created = await createProduct(parsed.data);
    return NextResponse.json(
      { data: created, message: "Produk berhasil ditambahkan." },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
