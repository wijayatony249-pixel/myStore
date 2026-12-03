import { requireAdmin } from "@/lib/auth/guards";
import { getCategoryOptions } from "@/lib/services/category.service";
import { listProducts } from "@/lib/services/product.service";
import { ProductManager } from "@/components/produk/ProductManager";

interface ProdukPageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    page?: string;
  }>;
}

export default async function ProdukPage({ searchParams }: ProdukPageProps) {
  await requireAdmin();

  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const categoryId = Math.max(Number(params.category ?? "0") || 0, 0);
  const page = Math.max(Number(params.page ?? "1") || 1, 1);

  const [initialData, categories] = await Promise.all([
    listProducts({
      search,
      categoryId: categoryId > 0 ? categoryId : undefined,
      page,
      pageSize: 10,
    }),
    getCategoryOptions(),
  ]);

  return (
    <ProductManager
      initialData={initialData}
      categories={categories}
      initialSearch={search}
      initialCategoryId={categoryId}
    />
  );
}
