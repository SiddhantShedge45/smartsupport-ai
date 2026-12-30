"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { AlertTriangle, Clock3, Ticket } from "lucide-react";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import { SlaStatusBadge } from "@/components/sla/sla-status-badge";
import {
  formatDateTime,
  formatDuration,
} from "@/components/sla/ticket-sla-panel";
import { useCurrentTime } from "@/components/sla/use-current-time";
import {
  getMockSessionSnapshot,
  parseMockUserSnapshot,
  subscribeToMockSession,
} from "@/lib/mock/auth";
import {
  getMockDepartmentsSnapshot,
  parseMockDepartmentsSnapshot,
  subscribeToMockDepartments,
} from "@/lib/mock/departments";
import {
  getSlaPoliciesSnapshot,
  getTicketSla,
  parseSlaPoliciesSnapshot,
  saveSlaPolicies,
  slaPriorityLabels,
  subscribeToSlaPolicies,
  type MockSlaPolicies,
} from "@/lib/mock/sla";
import {
  getMockTicketsSnapshot,
  parseMockTicketsSnapshot,
  subscribeToMockTickets,
  type MockTicket,
} from "@/lib/mock/tickets";
import type { TicketPriority } from "@/lib/types/dashboard";

type SlaFilter = "all" | "on_track" | "approaching" | "breached" | "met";
type EscalationFilter = "all" | 0 | 1 | 2 | 3;

const priorities: TicketPriority[] = ["urgent", "high", "medium", "low"];
const activeTicketStatuses = new Set(["open", "in_progress", "pending"]);
const slaFilters: Array<{ value: SlaFilter; label: string }> = [
  { value: "all", label: "All SLA statuses" },
  { value: "on_track", label: "On track" },
  { value: "approaching", label: "Approaching" },
  { value: "breached", label: "Breached" },
  { value: "met", label: "Met" },
];

export function SlaDashboard() {
  const now = useCurrentTime();
  const sessionSnapshot = useSyncExternalStore(
    subscribeToMockSession,
    getMockSessionSnapshot,
    () => null,
  );
  const user = parseMockUserSnapshot(sessionSnapshot);
  const policySnapshot = useSyncExternalStore(
    subscribeToSlaPolicies,
    getSlaPoliciesSnapshot,
    () => "",
  );
  const policies = parseSlaPoliciesSnapshot(policySnapshot);
  const ticketSnapshot = useSyncExternalStore(
    subscribeToMockTickets,
    getMockTicketsSnapshot,
    () => "[]",
  );
  const tickets = parseMockTicketsSnapshot(ticketSnapshot);
  const departmentSnapshot = useSyncExternalStore(
    subscribeToMockDepartments,
    getMockDepartmentsSnapshot,
    () => "[]",
  );
  const departments = parseMockDepartmentsSnapshot(departmentSnapshot);
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "all">(
    "all",
  );
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [slaFilter, setSlaFilter] = useState<SlaFilter>("all");
  const [escalationFilter, setEscalationFilter] =
    useState<EscalationFilter>("all");
  const [policyMessage, setPolicyMessage] = useState("");
  const [policyError, setPolicyError] = useState("");

  const evaluatedTickets = tickets.map((ticket) => ({
    ticket,
    sla: getTicketSla(ticket, now, policies),
  }));
  const activeTickets = evaluatedTickets.filter(({ ticket }) =>
    activeTicketStatuses.has(ticket.status),
  );
  const approachingCount = activeTickets.filter(
    (item) => item.sla.status === "approaching",
  ).length;
  const breachedCount = activeTickets.filter(
    (item) => item.sla.status === "breached",
  ).length;
  const completedTickets = evaluatedTickets.filter(
    ({ ticket }) => ticket.status === "resolved" || ticket.status === "closed",
  );
  const compliantCount = completedTickets.filter(
    ({ sla }) =>
      sla.responseStatus === "met" && sla.resolutionStatus === "met",
  ).length;
  const compliance = completedTickets.length
    ? Math.round((compliantCount / completedTickets.length) * 100)
    : 0;
  const departmentNames = [
    ...new Set([
      ...departments.map((department) => department.name),
      ...tickets.map((ticket) => ticket.department),
    ]),
  ].sort((first, second) => first.localeCompare(second));
  const filteredTickets = evaluatedTickets.filter(({ ticket, sla }) => {
    return (
      (priorityFilter === "all" || ticket.priority === priorityFilter) &&
      (departmentFilter === "all" ||
        ticket.department === departmentFilter) &&
      (slaFilter === "all" || sla.status === slaFilter) &&
      (escalationFilter === "all" ||
        (ticket.escalationLevel ?? 0) === escalationFilter)
    );
  });

  function savePolicies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextPolicies: MockSlaPolicies = {
      urgent: {
        responseHours: Number(formData.get("urgent.responseHours")),
        resolutionHours: Number(formData.get("urgent.resolutionHours")),
      },
      high: {
        responseHours: Number(formData.get("high.responseHours")),
        resolutionHours: Number(formData.get("high.resolutionHours")),
      },
      medium: {
        responseHours: Number(formData.get("medium.responseHours")),
        resolutionHours: Number(formData.get("medium.resolutionHours")),
      },
      low: {
        responseHours: Number(formData.get("low.responseHours")),
        resolutionHours: Number(formData.get("low.resolutionHours")),
      },
    };
    const result = saveSlaPolicies(nextPolicies);
    setPolicyError(result.success ? "" : result.error);
    setPolicyMessage(
      result.success ? "SLA policies saved in this browser." : "",
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          Ticket operations
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          SLA &amp; Escalations
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Monitor response and resolution targets, and review escalations. Mock data only.
        </p>
      </div>

      {user?.role === "admin" || user?.role === "department-head" ? (
        <Surface>
          <SurfaceHeader
            title="SLA policy configuration"
            description="Set response and resolution targets in whole hours. Policies are saved in this browser."
          />
          <form
            key={policySnapshot}
            className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4"
            onSubmit={savePolicies}
          >
            {priorities.map((priority) => (
              <fieldset
                key={priority}
                className="min-w-0 rounded-lg border border-border p-3"
              >
                <legend className="px-1 text-sm font-semibold">
                  {slaPriorityLabels[priority]}
                </legend>
                <label className="mt-1 flex flex-col gap-1.5 text-xs text-muted-foreground">
                  Response (hours)
                  <input
                    name={`${priority}.responseHours`}
                    type="number"
                    min="1"
                    max="720"
                    step="1"
                    defaultValue={policies[priority].responseHours}
                    required
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </label>
                <label className="mt-3 flex flex-col gap-1.5 text-xs text-muted-foreground">
                  Resolution (hours)
                  <input
                    name={`${priority}.resolutionHours`}
                    type="number"
                    min="1"
                    max="720"
                    step="1"
                    defaultValue={policies[priority].resolutionHours}
                    required
                    className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </label>
              </fieldset>
            ))}
            <div className="flex flex-col justify-end gap-2 sm:col-span-2 xl:col-span-4">
              {policyError ? (
                <p role="alert" className="text-sm text-destructive">
                  {policyError}
                </p>
              ) : null}
              {policyMessage ? (
                <p role="status" className="text-sm text-emerald-700">
                  {policyMessage}
                </p>
              ) : null}
              <button
                type="submit"
                className="inline-flex h-9 self-end items-center justify-center rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Save SLA policies
              </button>
            </div>
          </form>
        </Surface>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Active tickets"
          value={activeTickets.length}
          detail="Open, in progress, or on hold"
          tone="neutral"
        />
        <SummaryCard
          title="Approaching deadlines"
          value={approachingCount}
          detail="Active tickets nearing their target"
          tone="approaching"
        />
        <SummaryCard
          title="Breached SLAs"
          value={breachedCount}
          detail="Open overdue or resolved after target"
          tone="breached"
        />
        <SummaryCard
          title="SLA compliance"
          value={`${compliance}%`}
          detail={`${compliantCount} of ${completedTickets.length} completed within target`}
          tone="neutral"
        />
      </div>

      <Surface>
        <SurfaceHeader
          title="Department SLA status"
          description="Ticket counts by SLA state, grouped by assigned department."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-5 py-3 font-medium">Department</th>
                <th className="px-3 py-3 font-medium">Total</th>
                <th className="px-3 py-3 font-medium">On track</th>
                <th className="px-3 py-3 font-medium">Met</th>
                <th className="px-3 py-3 font-medium">Approaching</th>
                <th className="px-5 py-3 font-medium">Breached</th>
              </tr>
            </thead>
            <tbody>
              {departmentNames.map((name) => {
                const departmentTickets = evaluatedTickets.filter(
                  (item) => item.ticket.department === name,
                );
                return (
                  <tr key={name} className="border-b border-border last:border-0">
                    <td className="px-5 py-3 font-medium">{name}</td>
                    <td className="px-3 py-3 tabular-nums">
                      {departmentTickets.length}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {departmentTickets.filter(
                        (item) => item.sla.status === "on_track",
                      ).length}
                    </td>
                    <td className="px-3 py-3 tabular-nums text-emerald-700">
                      {
                        departmentTickets.filter(
                          (item) => item.sla.status === "met",
                        ).length
                      }
                    </td>
                    <td className="px-3 py-3 tabular-nums text-amber-800">
                      {
                        departmentTickets.filter(
                          (item) => item.sla.status === "approaching",
                        ).length
                      }
                    </td>
                    <td className="px-5 py-3 tabular-nums text-red-700">
                      {
                        departmentTickets.filter(
                          (item) => item.sla.status === "breached",
                        ).length
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Surface>

      <Surface>
        <SurfaceHeader
          title="Ticket SLA queue"
          description="Filter by department, priority, SLA status, and escalation level."
        />
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2 xl:grid-cols-4">
          <label>
            <span className="sr-only">Filter by priority</span>
            <select
              value={priorityFilter}
              onChange={(event) =>
                setPriorityFilter(event.target.value as TicketPriority | "all")
              }
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="all">All priorities</option>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {slaPriorityLabels[priority]}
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
              {departmentNames.map((department) => (
                <option key={department} value={department}>
                  {department}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by SLA status</span>
            <select
              value={slaFilter}
              onChange={(event) =>
                setSlaFilter(event.target.value as SlaFilter)
              }
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {slaFilters.map((filter) => (
                <option key={filter.value} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter by escalation level</span>
            <select
              value={escalationFilter}
              onChange={(event) => {
                const value = event.target.value;
                setEscalationFilter(
                  value === "all" ? "all" : (Number(value) as 0 | 1 | 2 | 3),
                );
              }}
              className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="all">All escalation levels</option>
              <option value="0">No escalation</option>
              <option value="1">Level 1</option>
              <option value="2">Level 2</option>
              <option value="3">Level 3</option>
            </select>
          </label>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-5 py-3 font-medium">Ticket</th>
                <th className="px-3 py-3 font-medium">Department</th>
                <th className="px-3 py-3 font-medium">Priority</th>
                <th className="px-3 py-3 font-medium">Age</th>
                <th className="px-3 py-3 font-medium">Deadline</th>
                <th className="px-5 py-3 font-medium">SLA status</th>
                <th className="px-3 py-3 font-medium">Escalation</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.map(({ ticket, sla }) => (
                <SlaTicketRow
                  key={ticket.id}
                  ticket={ticket}
                  sla={sla}
                  now={now}
                />
              ))}
            </tbody>
          </table>
          {filteredTickets.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-muted-foreground">
              No tickets match these SLA filters.
            </p>
          ) : null}
        </div>
      </Surface>
    </div>
  );
}

function SummaryCard({
  title,
  value,
  detail,
  tone,
}: {
  title: string;
  value: number | string;
  detail: string;
  tone: "neutral" | "approaching" | "breached";
}) {
  const Icon =
    tone === "breached" ? AlertTriangle : tone === "approaching" ? Clock3 : Ticket;
  return (
    <Surface className="p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <Icon
          className={`size-4 ${
            tone === "breached"
              ? "text-red-700"
              : tone === "approaching"
                ? "text-amber-800"
                : "text-primary"
          }`}
        />
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </Surface>
  );
}

function SlaTicketRow({
  ticket,
  sla,
  now,
}: {
  ticket: MockTicket;
  sla: ReturnType<typeof getTicketSla>;
  now: number;
}) {
  const isComplete = ticket.status === "resolved" || ticket.status === "closed";
  return (
    <tr className="border-b border-border last:border-0">
      <td className="max-w-80 px-5 py-3">
        <Link
          href={`/tickets/${ticket.id}`}
          className="block truncate font-medium text-primary hover:underline"
        >
          {ticket.id} · {ticket.subject}
        </Link>
      </td>
      <td className="px-3 py-3 text-muted-foreground">{ticket.department}</td>
      <td className="px-3 py-3">{slaPriorityLabels[ticket.priority]}</td>
      <td className="px-3 py-3 whitespace-nowrap">
        {now ? formatDuration(sla.ageMs) : "Calculating…"}
      </td>
      <td className="px-3 py-3 whitespace-nowrap">
        {formatDateTime(sla.resolutionDeadline)}
        {!isComplete && now ? (
          <span className="mt-1 block text-xs text-muted-foreground">
            {sla.remainingResolutionMs < 0
              ? `Overdue by ${formatDuration(Math.abs(sla.remainingResolutionMs))}`
              : `${formatDuration(sla.remainingResolutionMs)} remaining`}
          </span>
        ) : null}
      </td>
      <td className="px-5 py-3">
        <SlaStatusBadge status={sla.status} />
      </td>
      <td className="px-3 py-3">
        {(ticket.escalationLevel ?? 0) > 0
          ? `Level ${ticket.escalationLevel}`
          : "—"}
      </td>
    </tr>
  );
}
