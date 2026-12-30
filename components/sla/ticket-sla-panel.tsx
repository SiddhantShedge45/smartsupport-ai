"use client";

import { AlertTriangle, Clock3 } from "lucide-react";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import { useCurrentTime } from "@/components/sla/use-current-time";
import { SlaStatusBadge } from "@/components/sla/sla-status-badge";
import {
  getSlaPoliciesSnapshot,
  getTicketSla,
  parseSlaPoliciesSnapshot,
  slaPriorityLabels,
  subscribeToSlaPolicies,
} from "@/lib/mock/sla";
import type { MockTicket } from "@/lib/mock/tickets";
import { useSyncExternalStore } from "react";

export function TicketSlaPanel({ ticket }: { ticket: MockTicket }) {
  const now = useCurrentTime();
  const policySnapshot = useSyncExternalStore(
    subscribeToSlaPolicies,
    getSlaPoliciesSnapshot,
    () => "",
  );
  const policies = parseSlaPoliciesSnapshot(policySnapshot);
  const policy = policies[ticket.priority];
  const sla = getTicketSla(ticket, now, policies);
  const isComplete = ticket.status === "resolved" || ticket.status === "closed";

  return (
    <Surface>
      <SurfaceHeader
        title="Service level agreement"
        description={`${slaPriorityLabels[ticket.priority]} priority · ${policy.responseHours} hour response · ${policy.resolutionHours} hour resolution`}
      />
      <div className="grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">Overall SLA status</p>
          <div className="mt-2">
            <SlaStatusBadge status={sla.status} />
          </div>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Ticket age</p>
          <p className="mt-2 text-sm font-medium">
            {now ? formatDuration(sla.ageMs) : "Calculating…"}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Resolution SLA</p>
          <p
            className={`mt-2 flex items-center gap-1.5 text-sm font-semibold ${
              sla.status === "breached"
                ? "text-red-700"
                : sla.status === "approaching"
                  ? "text-amber-800"
                  : ""
            }`}
          >
            {sla.status === "breached" ? (
              <AlertTriangle className="size-4" />
            ) : (
              <Clock3 className="size-4" />
            )}
            {!now
              ? "Calculating…"
              : isComplete
                ? sla.resolutionStatus === "breached"
                  ? `Breached by ${formatDuration(Math.abs(sla.remainingResolutionMs))}`
                  : "Resolved within target"
                : sla.remainingResolutionMs < 0
                  ? `Overdue by ${formatDuration(Math.abs(sla.remainingResolutionMs))}`
                  : `${formatDuration(sla.remainingResolutionMs)} remaining`}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Resolution deadline</p>
          <p className="mt-2 text-sm font-medium">
            {now ? formatDateTime(sla.resolutionDeadline) : "Calculating…"}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Response SLA</p>
          <p className="mt-2 text-sm font-medium">
            {ticket.firstResponseAt || isComplete
              ? sla.responseStatus === "breached"
                ? "Response target breached"
                : "Response received within target"
              : now
                ? sla.remainingResponseMs < 0
                  ? `Overdue by ${formatDuration(Math.abs(sla.remainingResponseMs))}`
                  : `${formatDuration(sla.remainingResponseMs)} remaining`
                : "Calculating…"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Response deadline:{" "}
            {now ? formatDateTime(sla.responseDeadline) : "Calculating…"}
          </p>
        </div>
      </div>
    </Surface>
  );
}

export function formatDuration(milliseconds: number) {
  const totalMinutes = Math.floor(Math.max(0, milliseconds) / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatDateTime(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}
