import { requireAdmin } from "@/lib/auth/guards";
import { listCategories } from "@/lib/services/category.service";
import { CategoryManager } from "@/components/kategori/CategoryManager";

interface KategoriPageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
  }>;
}

export default async function KategoriPage({ searchParams }: KategoriPageProps) {
  await requireAdmin();

  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const page = Math.max(Number(params.page ?? "1") || 1, 1);

  const initialData = await listCategories({ search, page, pageSize: 10 });

  return <CategoryManager initialData={initialData} initialSearch={search} />;
}
