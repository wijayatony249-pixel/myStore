import { requireSession } from "@/lib/auth/guards";
import { DashboardShell } from "@/components/layout/DashboardShell";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await requireSession();

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
