import { requireSession } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import {
  getCashierOptions,
  listTransactions,
} from "@/lib/services/transaction.service";
import { TransactionHistoryManager } from "@/components/transaksi/TransactionHistoryManager";

interface TransaksiPageProps {
  searchParams: Promise<{
    search?: string;
    from?: string;
    to?: string;
    cashier?: string;
    page?: string;
  }>;
}

export default async function TransaksiPage({
  searchParams,
}: TransaksiPageProps) {
  const user = await requireSession();
  const isAdmin = user.role === ROLES.ADMIN;

  const params = await searchParams;
  const search = params.search?.trim() ?? "";
  const from = params.from?.trim() ?? "";
  const to = params.to?.trim() ?? "";
  const cashierParam = isAdmin ? params.cashier?.trim() ?? "" : "";
  const cashierId =
    isAdmin && cashierParam ? Math.max(Number(cashierParam) || 0, 0) : 0;
  const page = Math.max(Number(params.page ?? "1") || 1, 1);

  const [initialData, cashiers] = await Promise.all([
    listTransactions({
      currentUserId: user.userId,
      currentUserRole: user.role,
      search,
      dateFrom: from || undefined,
      dateTo: to || undefined,
      cashierId: cashierId > 0 ? cashierId : undefined,
      page,
      pageSize: 10,
    }),
    isAdmin ? getCashierOptions() : Promise.resolve([]),
  ]);

  return (
    <TransactionHistoryManager
      initialData={initialData}
      isAdmin={isAdmin}
      cashiers={cashiers}
      initialFilters={{
        search,
        from,
        to,
        cashier: cashierId > 0 ? String(cashierId) : "",
      }}
    />
  );
}
