import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ProductInput } from "@/lib/validations/product";
import { ServiceError, type PaginatedResult } from "./category.service";

export interface ProductDTO {
  id: number;
  category_id: number;
  category_name: string;
  code: string;
  name: string;
  price: number;
  stock: number;
  unit: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

function mapProductToDTO(row: {
  id: number;
  category_id: number;
  code: string;
  name: string;
  price: Prisma.Decimal;
  stock: Prisma.Decimal;
  unit: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  category: { name: string };
}): ProductDTO {
  return {
    id: row.id,
    category_id: row.category_id,
    category_name: row.category.name,
    code: row.code,
    name: row.name,
    price: Number(row.price),
    stock: Number(row.stock),
    unit: row.unit,
    is_active: row.is_active,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  };
}

export async function listProducts(params: {
  search?: string;
  categoryId?: number;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<ProductDTO>> {
  const pageSize = Math.min(Math.max(params.pageSize ?? 10, 1), 50);
  const requestedPage = Math.max(params.page ?? 1, 1);
  const search = params.search?.trim() ?? "";

  const where: Prisma.ProductWhereInput = {};

  if (search) {
    where.OR = [
      { code: { contains: search } },
      { name: { contains: search } },
    ];
  }

  if (params.categoryId && params.categoryId > 0) {
    where.category_id = params.categoryId;
  }

  const totalItems = await prisma.product.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await prisma.product.findMany({
    where,
    include: {
      category: {
        select: { name: true },
      },
    },
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return {
    items: rows.map(mapProductToDTO),
    totalItems,
    totalPages,
    page,
    pageSize,
  };
}

export async function createProduct(input: ProductInput): Promise<ProductDTO> {
  const category = await prisma.category.findUnique({
    where: { id: input.category_id },
  });
  if (!category) {
    throw new ServiceError("Kategori yang dipilih tidak ditemukan.", 400);
  }

  const existingCode = await prisma.product.findUnique({
    where: { code: input.code },
    select: { id: true },
  });
  if (existingCode) {
    throw new ServiceError("Kode produk sudah digunakan.", 409);
  }

  try {
    const created = await prisma.product.create({
      data: {
        category_id: input.category_id,
        code: input.code,
        name: input.name,
        price: input.price.toFixed(2),
        stock: input.stock.toFixed(2),
        unit: input.unit,
        is_active: input.is_active,
      },
      include: {
        category: { select: { name: true } },
      },
    });
    return mapProductToDTO(created);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("Kode produk sudah digunakan.", 409);
    }
    throw new ServiceError("Gagal menyimpan produk.", 500);
  }
}

export async function updateProduct(
  id: number,
  input: ProductInput
): Promise<ProductDTO> {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new ServiceError("Produk tidak ditemukan.", 404);
  }

  const category = await prisma.category.findUnique({
    where: { id: input.category_id },
  });
  if (!category) {
    throw new ServiceError("Kategori yang dipilih tidak ditemukan.", 400);
  }

  const duplicateCode = await prisma.product.findFirst({
    where: {
      code: input.code,
      NOT: { id },
    },
    select: { id: true },
  });
  if (duplicateCode) {
    throw new ServiceError("Kode produk sudah digunakan.", 409);
  }

  try {
    const updated = await prisma.product.update({
      where: { id },
      data: {
        category_id: input.category_id,
        code: input.code,
        name: input.name,
        price: input.price.toFixed(2),
        stock: input.stock.toFixed(2),
        unit: input.unit,
        is_active: input.is_active,
      },
      include: {
        category: { select: { name: true } },
      },
    });
    return mapProductToDTO(updated);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ServiceError("Kode produk sudah digunakan.", 409);
    }
    throw new ServiceError("Gagal memperbarui produk.", 500);
  }
}

/**
 * Mengecek apakah produk pernah dipakai dalam transaksi.
 * Dipersiapkan agar produk yang pernah terjual tidak dihapus permanen (Phase 3+).
 */
export async function hasProductTransactions(productId: number): Promise<boolean> {
  const count = await prisma.transactionItem.count({
    where: { product_id: productId },
  });
  return count > 0;
}

/**
 * Jika produk pernah terjual, produk dinonaktifkan (is_active = false)
 * agar histori transaksi tetap terjaga. Jika belum pernah terjual, dapat dihapus.
 */
export async function removeOrDeactivateProduct(id: number): Promise<{
  deactivated: boolean;
  message: string;
}> {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new ServiceError("Produk tidak ditemukan.", 404);
  }

  const hasTransactions = await hasProductTransactions(id);
  if (hasTransactions) {
    await prisma.product.update({
      where: { id },
      data: { is_active: false },
    });
    return {
      deactivated: true,
      message:
        "Produk sudah memiliki riwayat transaksi sehingga dinonaktifkan.",
    };
  }

  await prisma.product.delete({ where: { id } });
  return {
    deactivated: false,
    message: "Produk berhasil dihapus.",
  };
}
