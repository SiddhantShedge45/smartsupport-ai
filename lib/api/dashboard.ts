import { apiClient } from "@/lib/api/client";
import { dashboardOverview } from "@/lib/mock/dashboard";
import type { DashboardOverview } from "@/lib/types/dashboard";

export const DASHBOARD_OVERVIEW_PATH = "/dashboard/overview";

export async function getDashboardOverview(): Promise<DashboardOverview> {
  if (process.env.NEXT_PUBLIC_USE_LIVE_API === "true") {
    const response = await apiClient.get<DashboardOverview>(
      DASHBOARD_OVERVIEW_PATH,
    );
    return response.data;
  }

  return dashboardOverview;
}
