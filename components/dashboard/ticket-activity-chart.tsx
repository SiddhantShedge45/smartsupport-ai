"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import type { ActivityPoint } from "@/lib/types/dashboard";

export function TicketActivityChart({
  data,
  description = "Sample data · opened and resolved over the last 14 days",
}: {
  data: ActivityPoint[];
  description?: string;
}) {
  return (
    <Surface>
      <SurfaceHeader
        title="Ticket activity"
        description={description}
      />
      <div className="px-2 pt-4 pb-2 sm:px-4">
        <div className="mb-3 flex items-center gap-4 px-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-[#2563EB]" />
            Opened
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-sm bg-[#94A3B8]" />
            Resolved
          </span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 11 }}
                interval="preserveStartEnd"
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={32}
                tick={{ fill: "#64748b", fontSize: 11 }}
              />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                contentStyle={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  fontSize: 12,
                  boxShadow: "0 1px 2px rgba(15, 23, 42, 0.06)",
                }}
              />
              <Line
                type="monotone"
                dataKey="opened"
                name="Opened"
                stroke="#2563EB"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#94A3B8"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Surface>
  );
}
