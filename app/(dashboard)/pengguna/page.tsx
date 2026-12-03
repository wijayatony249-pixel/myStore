import { requireAdmin } from "@/lib/auth/guards";
import { listUsers } from "@/lib/services/user.service";
import { UserManager } from "@/components/pengguna/UserManager";

interface PenggunaPageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
  }>;
}

export default async function PenggunaPage({ searchParams }: PenggunaPageProps) {
  await requireAdmin();

  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const page = Math.max(Number(params.page ?? "1") || 1, 1);

  const initialData = await listUsers({ search, page, pageSize: 10 });

  return <UserManager initialData={initialData} initialSearch={search} />;
}
