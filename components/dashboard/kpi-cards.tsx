import {
  CircleCheck,
  Gauge,
  Inbox,
  Ticket,
  type LucideIcon,
} from "lucide-react";
import { Surface } from "@/components/ui/surface";
import type { KpiMetric } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const icons: Record<KpiMetric["id"], LucideIcon> = {
  total: Ticket,
  open: Inbox,
  resolved: CircleCheck,
  sla: Gauge,
};

export function KpiCards({ metrics }: { metrics: KpiMetric[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map((metric) => {
        const Icon = icons[metric.id];
        return (
          <Surface key={metric.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-muted-foreground">
                {metric.label}
              </p>
              <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-primary">
                <Icon className="size-4" />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight">
              {metric.value}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              <span
                className={cn(
                  "font-medium",
                  metric.tone === "positive" && "text-emerald-700",
                  metric.tone === "negative" && "text-red-700",
                  metric.tone === "neutral" && "text-foreground",
                )}
              >
                {metric.delta}
              </span>{" "}
              {metric.detail}
            </p>
          </Surface>
        );
      })}
    </div>
  );
}
