import { BrainCircuit, CircleAlert, Lightbulb, TrendingDown } from "lucide-react";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import type { OrganizationalInsight } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const insightIcons = {
  info: Lightbulb,
  positive: TrendingDown,
  warning: CircleAlert,
};

const insightStyles = {
  info: "bg-blue-50 text-blue-700",
  positive: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-800",
};

export function OrganizationalIntelligencePanel({
  insights,
}: {
  insights: OrganizationalInsight[];
}) {
  return (
    <Surface>
      <SurfaceHeader
        title="Organizational intelligence"
        description="Sample insights from ticket patterns, resolution trends, and team capacity"
      />
      <ul className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight) => {
          const Icon = insightIcons[insight.tone];

          return (
            <li
              key={insight.id}
              className="rounded-lg border border-border bg-background p-4"
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    insightStyles[insight.tone],
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    {insight.category}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold">{insight.title}</h3>
                </div>
              </div>
              <p className="mt-3 text-sm leading-5 text-muted-foreground">
                {insight.description}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-foreground">
                <BrainCircuit className="size-3.5 text-primary" />
                {insight.signal}
              </p>
            </li>
          );
        })}
      </ul>
    </Surface>
  );
}
