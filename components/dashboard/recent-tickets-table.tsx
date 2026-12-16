import { Surface, SurfaceHeader } from "@/components/ui/surface";
import type { Ticket, TicketPriority, TicketStatus } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const statusLabel: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
};

const priorityLabel: Record<TicketPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export function RecentTicketsTable({ tickets }: { tickets: Ticket[] }) {
  return (
    <Surface>
      <SurfaceHeader
        title="Recent tickets"
        description="Sample data · latest updates across departments"
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b border-border">
              <th className="px-5 py-3 font-medium">ID</th>
              <th className="px-3 py-3 font-medium">Subject</th>
              <th className="px-3 py-3 font-medium">Department</th>
              <th className="px-3 py-3 font-medium">Assignee</th>
              <th className="px-3 py-3 font-medium">Priority</th>
              <th className="px-3 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3 font-medium text-foreground">
                  {ticket.id}
                </td>
                <td className="max-w-64 px-3 py-3">
                  <p className="truncate font-medium text-foreground">
                    {ticket.subject}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {ticket.requester}
                  </p>
                </td>
                <td className="px-3 py-3 text-muted-foreground">
                  {ticket.department}
                </td>
                <td className="px-3 py-3">{ticket.assignee}</td>
                <td className="px-3 py-3">
                  <StatusPill
                    label={priorityLabel[ticket.priority]}
                    tone={
                      ticket.priority === "urgent" || ticket.priority === "high"
                        ? "warning"
                        : "neutral"
                    }
                  />
                </td>
                <td className="px-3 py-3">
                  <StatusPill
                    label={statusLabel[ticket.status]}
                    tone={ticket.status === "resolved" ? "positive" : "neutral"}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Surface>
  );
}

function StatusPill({
  label,
  tone,
}: {
  label: string;
  tone: "neutral" | "positive" | "warning" | "danger";
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-muted text-foreground",
        tone === "positive" && "bg-emerald-50 text-emerald-800",
        tone === "warning" && "bg-amber-50 text-amber-800",
        tone === "danger" && "bg-red-50 text-red-700",
      )}
    >
      {label}
    </span>
  );
}
