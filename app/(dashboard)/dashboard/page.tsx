import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { CashierDashboard } from "@/components/dashboard/CashierDashboard";
import { requireSession } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import {
  getAdminDashboardData,
  getCashierDashboardData,
} from "@/lib/services/dashboard.service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireSession();

  if (user.role === ROLES.ADMIN) {
    const data = await getAdminDashboardData();
    return <AdminDashboard data={data} userName={user.name} />;
  }

  const data = await getCashierDashboardData(user.userId);
  return <CashierDashboard data={data} user={user} />;
}
