"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import { TicketStatusBadge } from "@/components/tickets/ticket-status-badge";
import {
  getMockSessionSnapshot,
  parseMockUserSnapshot,
  subscribeToMockSession,
} from "@/lib/mock/auth";
import {
  getMockTicketsSnapshot,
  parseMockTicketsSnapshot,
  subscribeToMockTickets,
  ticketDepartments,
} from "@/lib/mock/tickets";
import type { MockTicket } from "@/lib/mock/tickets";
import type { TicketPriority, TicketStatus } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const statuses: TicketStatus[] = [
  "open",
  "in_progress",
  "pending",
  "resolved",
  "closed",
];
const priorities: TicketPriority[] = ["urgent", "high", "medium", "low"];
const queueFilters = [
  { value: "all", label: "All Tickets" },
  { value: "unanswered", label: "Unanswered" },
  { value: "unclosed", label: "Unclosed" },
  { value: "unassigned", label: "Unassigned" },
  { value: "assigned-to-me", label: "Assigned to Me" },
] as const;
type QueueFilter = (typeof queueFilters)[number]["value"];
const statusLabels: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In Progress",
  pending: "On Hold",
  resolved: "Resolved",
  closed: "Closed",
};

export function TicketList({ scope }: { scope: "mine" | "all" }) {
  const sessionSnapshot = useSyncExternalStore(
    subscribeToMockSession,
    getMockSessionSnapshot,
    () => null,
  );
  const user = parseMockUserSnapshot(sessionSnapshot);
  const ticketSnapshot = useSyncExternalStore(
    subscribeToMockTickets,
    getMockTicketsSnapshot,
    () => "[]",
  );
  const tickets = parseMockTicketsSnapshot(ticketSnapshot);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TicketStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "all">(
    "all",
  );
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("all");

  const scopedTickets =
    (scope === "mine" || user?.role === "user") && user
      ? tickets.filter(
          (ticket) =>
            ticket.requester.toLowerCase() === user.name.toLowerCase() ||
            ticket.requester.toLowerCase() === user.email.toLowerCase(),
        )
      : scope === "mine" || user?.role === "user"
        ? []
        : tickets;
  const normalizedQuery = query.trim().toLowerCase();
  const filteredTickets = scopedTickets.filter((ticket) => {
    const matchesQuery =
      !normalizedQuery ||
      [
        ticket.id,
        ticket.subject,
        ticket.requester,
        ticket.department,
        ticket.assignee,
      ].some((value) => value.toLowerCase().includes(normalizedQuery));

    const matchesQueueFilter =
      queueFilter === "all" ||
      (queueFilter === "unanswered" &&
        !ticket.firstResponseAt &&
        !(ticket.comments ?? []).some(
          (comment) => comment.role.trim().toLowerCase() !== "user",
        )) ||
      (queueFilter === "unclosed" && ticket.status !== "closed") ||
      (queueFilter === "unassigned" && ticket.assignee === "Unassigned") ||
      (queueFilter === "assigned-to-me" &&
        Boolean(user && ticket.assignee === user.name));

    return (
      matchesQuery &&
      matchesQueueFilter &&
      (statusFilter === "all" || ticket.status === statusFilter) &&
      (priorityFilter === "all" || ticket.priority === priorityFilter) &&
      (departmentFilter === "all" ||
        ticket.department === departmentFilter)
    );
  });
  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">
            Ticket management
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {scope === "mine" || user?.role === "user"
              ? "My tickets"
              : "All tickets"}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Browse and track requests across your workspace. Mock data only.
          </p>
        </div>
        <Link
          href="/tickets/new"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Plus className="size-4" />
          Create ticket
        </Link>
      </div>

      <Surface>
        <SurfaceHeader
          title={scope === "mine" ? "Your requests" : "Ticket queue"}
          description="Search tickets or narrow the list with filters."
        />
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="relative min-w-0">
            <span className="sr-only">Search tickets</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search tickets..."
              className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as TicketStatus | "all")
              }
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="all">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {statusLabels[status]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by priority</span>
            <select
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(
                  event.target.value as TicketPriority | "all",
                )
              }
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="all">All priorities</option>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by department</span>
            <select
              value={departmentFilter}
              onChange={(event) => setDepartmentFilter(event.target.value)}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="all">All departments</option>
              {[...new Set([
                ...ticketDepartments,
                ...scopedTickets.map((ticket) => ticket.department),
              ])].map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div
          role="group"
          aria-label="Ticket queue filters"
          className="flex flex-wrap gap-2 border-b border-border px-4 py-3"
        >
          {queueFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={queueFilter === filter.value}
              onClick={() => setQueueFilter(filter.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                queueFilter === filter.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-5 py-3 font-medium">Ticket ID</th>
                <th className="px-3 py-3 font-medium">Subject</th>
                <th className="px-3 py-3 font-medium">Requester</th>
                <th className="px-3 py-3 font-medium">Department</th>
                <th className="px-3 py-3 font-medium">Priority</th>
                <th className="px-3 py-3 font-medium">Assignee</th>
                <th className="px-3 py-3 font-medium">Created</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map((ticket) => (
                <TicketRow key={ticket.id} ticket={ticket} />
              ))}
            </tbody>
          </table>
          {filteredTickets.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium">No tickets found</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {scope === "mine" || user?.role === "user"
                  ? "Tickets you create will appear here."
                  : "Try changing your search or filters."}
              </p>
            </div>
          ) : null}
        </div>
      </Surface>

    </div>
  );
}

function TicketRow({ ticket }: { ticket: MockTicket }) {
  return (
    <tr className="border-b border-border last:border-0">
      <td className="px-5 py-3">
        <Link
          href={`/tickets/${ticket.id}`}
          className="font-medium text-primary hover:underline"
        >
          {ticket.id}
        </Link>
      </td>
      <td className="max-w-72 px-3 py-3">
        <Link
          href={`/tickets/${ticket.id}`}
          className="block max-w-full truncate text-left font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {ticket.subject}
        </Link>
      </td>
      <td className="px-3 py-3 whitespace-nowrap">{ticket.requester}</td>
      <td className="px-3 py-3 text-muted-foreground">{ticket.department}</td>
      <td className="px-3 py-3">
        <PriorityLabel priority={ticket.priority} />
      </td>
      <td className="px-3 py-3 whitespace-nowrap">{ticket.assignee}</td>
      <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
        {formatDate(ticket.createdAt)}
      </td>
      <td className="px-5 py-3">
        <TicketStatusBadge status={ticket.status} />
      </td>
    </tr>
  );
}

function PriorityLabel({ priority }: { priority: TicketPriority }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md px-2 py-1 text-xs font-medium",
        priority === "urgent" && "bg-red-50 text-red-700",
        priority === "high" && "bg-orange-50 text-orange-700",
        priority === "medium" && "bg-amber-50 text-amber-800",
        priority === "low" && "bg-slate-100 text-slate-600",
      )}
    >
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}
