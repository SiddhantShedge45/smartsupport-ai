"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import type { StatusSlice } from "@/lib/types/dashboard";

export function StatusDistributionChart({ data }: { data: StatusSlice[] }) {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  return (
    <Surface className="flex h-full flex-col">
      <SurfaceHeader
        title="Status distribution"
        description="Sample data · current ticket statuses"
      />
      <div className="flex flex-1 flex-col justify-center gap-4 px-5 py-4 sm:flex-row sm:items-center">
        <div className="mx-auto h-44 w-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="status"
                innerRadius={48}
                outerRadius={72}
                paddingAngle={2}
                strokeWidth={0}
              >
                {data.map((item) => (
                  <Cell key={item.status} fill={item.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  fontSize: 12,
                  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.06)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <ul className="min-w-0 flex-1 space-y-2">
          {data.map((item) => (
            <li key={item.status} className="flex items-center gap-2 text-sm">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="truncate text-muted-foreground">{item.status}</span>
              <span className="ml-auto font-medium tabular-nums">{item.count}</span>
              <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                {Math.round((item.count / total) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Surface>
  );
}
