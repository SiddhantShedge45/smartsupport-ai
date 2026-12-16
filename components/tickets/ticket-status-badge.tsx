import type { TicketStatus } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const labels: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  pending: "On Hold",
  resolved: "Resolved",
  closed: "Closed",
};

const styles: Record<TicketStatus, string> = {
  open: "bg-blue-50 text-blue-700",
  in_progress: "bg-violet-50 text-violet-700",
  pending: "bg-amber-50 text-amber-800",
  resolved: "bg-emerald-50 text-emerald-700",
  closed: "bg-slate-100 text-slate-600",
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium",
        styles[status],
      )}
    >
      {labels[status]}
    </span>
  );
}
