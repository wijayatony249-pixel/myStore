import { forbidden, notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { ServiceError } from "@/lib/services/category.service";
import { getTransactionDetailForUser } from "@/lib/services/transaction.service";
import { parsePositiveIntId } from "@/lib/utils/api-response";
import { TransactionDetailClient } from "@/components/transaksi/TransactionDetailClient";

interface TransaksiDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function TransaksiDetailPage({
  params,
}: TransaksiDetailPageProps) {
  const user = await requireSession();
  const { id: rawId } = await params;
  const transactionId = parsePositiveIntId(rawId);

  if (!transactionId) {
    notFound();
  }

  let detail;
  try {
    detail = await getTransactionDetailForUser({
      transactionId,
      currentUserId: user.userId,
      currentUserRole: user.role,
    });
  } catch (error) {
    if (error instanceof ServiceError) {
      if (error.status === 403) {
        forbidden();
      }
      if (error.status === 404) {
        notFound();
      }
    }
    throw error;
  }

  return (
    <TransactionDetailClient
      detail={detail}
      isAdmin={user.role === ROLES.ADMIN}
    />
  );
}
