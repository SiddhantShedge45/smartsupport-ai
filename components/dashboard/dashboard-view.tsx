import { DepartmentWorkloadOverview } from "@/components/dashboard/department-workload";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { OrganizationalIntelligencePanel } from "@/components/dashboard/organizational-intelligence";
import { RecentTicketsTable } from "@/components/dashboard/recent-tickets-table";
import { StatusDistributionChart } from "@/components/dashboard/status-distribution-chart";
import { TicketActivityChart } from "@/components/dashboard/ticket-activity-chart";
import type { DashboardOverview } from "@/lib/types/dashboard";

export function DashboardView({ overview }: { overview: DashboardOverview }) {
  const firstName = overview.user.name.split(" ")[0];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <section className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          {overview.dataSourceLabel}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {firstName}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Ticket volume, resolution progress, and department workload for the
          Northwind workspace. Figures on this page are sample data.
        </p>
      </section>
      <KpiCards metrics={overview.kpis} />
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TicketActivityChart data={overview.activity} />
        </div>
        <StatusDistributionChart data={overview.statusDistribution} />
      </section>
      <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentTicketsTable tickets={overview.recentTickets} />
        </div>
        <DepartmentWorkloadOverview departments={overview.departments} />
      </section>
      <OrganizationalIntelligencePanel insights={overview.insights} />
    </div>
  );
}
