import { prisma } from "@/lib/prisma";

export interface CategoryDTO {
  id: number;
  name: string;
  productCount: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryOption {
  id: number;
  name: string;
}

export interface PaginatedResult<T> {
  items: T[];
  totalItems: number;
  totalPages: number;
  page: number;
  pageSize: number;
}

export class ServiceError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function listCategories(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<CategoryDTO>> {
  const pageSize = Math.min(Math.max(params.pageSize ?? 10, 1), 50);
  const requestedPage = Math.max(params.page ?? 1, 1);
  const search = params.search?.trim() ?? "";

  const where = search
    ? {
        name: {
          contains: search,
        },
      }
    : undefined;

  const totalItems = await prisma.category.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await prisma.category.findMany({
    where,
    include: {
      _count: {
        select: { products: true },
      },
    },
    orderBy: [{ created_at: "desc" }, { id: "desc" }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const items: CategoryDTO[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    productCount: row._count.products,
    created_at: row.created_at.toISOString(),
    updated_at: row.updated_at.toISOString(),
  }));

  return {
    items,
    totalItems,
    totalPages,
    page,
    pageSize,
  };
}

export async function getCategoryOptions(): Promise<CategoryOption[]> {
  return prisma.category.findMany({
    select: {
      id: true,
      name: true,
    },
    orderBy: { name: "asc" },
  });
}

export async function createCategory(name: string): Promise<CategoryDTO> {
  const trimmed = name.trim();
  const created = await prisma.category.create({
    data: { name: trimmed },
  });

  return {
    id: created.id,
    name: created.name,
    productCount: 0,
    created_at: created.created_at.toISOString(),
    updated_at: created.updated_at.toISOString(),
  };
}

export async function updateCategory(
  id: number,
  name: string
): Promise<CategoryDTO> {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new ServiceError("Kategori tidak ditemukan.", 404);
  }

  const updated = await prisma.category.update({
    where: { id },
    data: { name: name.trim() },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    productCount: updated._count.products,
    created_at: updated.created_at.toISOString(),
    updated_at: updated.updated_at.toISOString(),
  };
}

export async function deleteCategory(id: number): Promise<void> {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new ServiceError("Kategori tidak ditemukan.", 404);
  }

  const usedCount = await prisma.product.count({
    where: { category_id: id },
  });

  if (usedCount > 0) {
    throw new ServiceError(
      "Kategori tidak dapat dihapus karena masih digunakan oleh produk.",
      409
    );
  }

  await prisma.category.delete({ where: { id } });
}
