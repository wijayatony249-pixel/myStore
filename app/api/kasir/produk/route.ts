import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import {
  findActiveProductByCode,
  searchPosProducts,
} from "@/lib/services/pos.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN, ROLES.KASIR]);
  if (!authResult.authorized) return authResult.response;

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") ?? "";
    const exact = searchParams.get("exact") === "1";

    if (exact) {
      const product = await findActiveProductByCode(query);
      if (!product) {
        return NextResponse.json(
          { error: "Produk dengan kode tersebut tidak ditemukan." },
          { status: 404 }
        );
      }
      return NextResponse.json({ product });
    }

    const items = await searchPosProducts({ query, limit: 24 });
    return NextResponse.json({ items });
  } catch (error) {
    return handleApiError(error);
  }
}
