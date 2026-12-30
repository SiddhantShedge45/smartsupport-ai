import { AlertTriangle, Check, Clock3 } from "lucide-react";
import type { TicketSlaStatus } from "@/lib/mock/sla";
import { cn } from "@/lib/utils";

const labels: Record<TicketSlaStatus, string> = {
  on_track: "On track",
  approaching: "Approaching",
  breached: "Breached",
  met: "Met",
};

export function SlaStatusBadge({
  status,
  className,
}: {
  status: TicketSlaStatus;
  className?: string;
}) {
  const Icon =
    status === "breached"
      ? AlertTriangle
      : status === "met"
        ? Check
        : Clock3;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium",
        status === "breached" && "bg-red-50 text-red-700",
        status === "approaching" && "bg-amber-50 text-amber-800",
        status === "on_track" && "bg-blue-50 text-blue-700",
        status === "met" && "bg-emerald-50 text-emerald-700",
        className,
      )}
    >
      <Icon className="size-3.5" />
      {labels[status]}
    </span>
  );
}
