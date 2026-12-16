import { notFound } from "next/navigation";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { isMockRole, mockRoles } from "@/lib/mock/auth";
import { dashboardOverview } from "@/lib/mock/dashboard";

export function generateStaticParams() {
  return mockRoles.map(({ id }) => ({ role: id }));
}

export default async function RoleDashboard({
  params,
}: {
  params: Promise<{ role: string }>;
}) {
  const { role } = await params;
  if (!isMockRole(role)) notFound();

  return <DashboardView overview={dashboardOverview} />;
}
