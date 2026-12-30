"use client";

import {
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  BrainCircuit,
  Building2,
  CircleHelp,
  Lightbulb,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { TicketActivityChart } from "@/components/dashboard/ticket-activity-chart";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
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
  subscribeToSlaPolicies,
} from "@/lib/mock/sla";
import {
  getMockTicketsSnapshot,
  parseMockTicketsSnapshot,
  subscribeToMockTickets,
  type MockTicket,
} from "@/lib/mock/tickets";
import type { ActivityPoint, TicketPriority } from "@/lib/types/dashboard";

const activeStatuses = new Set(["open", "in_progress", "pending"]);
const completeStatuses = new Set(["resolved", "closed"]);
const priorityLabels: Record<TicketPriority, string> = {
  urgent: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const suggestedQuestions = [
  "Which ticket category is recurring most often?",
  "Which department has the largest active backlog?",
  "How many active tickets are at SLA risk?",
  "How did ticket volume change in the latest sample week?",
];

export function AdvancedOrganizationalIntelligence() {
  const now = useCurrentTime();
  const sessionSnapshot = useSyncExternalStore(
    subscribeToMockSession,
    getMockSessionSnapshot,
    () => null,
  );
  const user = parseMockUserSnapshot(sessionSnapshot);
  const ticketsSnapshot = useSyncExternalStore(
    subscribeToMockTickets,
    getMockTicketsSnapshot,
    () => "[]",
  );
  const allTickets = parseMockTicketsSnapshot(ticketsSnapshot);
  const departmentSnapshot = useSyncExternalStore(
    subscribeToMockDepartments,
    getMockDepartmentsSnapshot,
    () => "[]",
  );
  const departments = parseMockDepartmentsSnapshot(departmentSnapshot);
  const policySnapshot = useSyncExternalStore(
    subscribeToSlaPolicies,
    getSlaPoliciesSnapshot,
    () => "",
  );
  const policies = parseSlaPoliciesSnapshot(policySnapshot);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl py-10 text-sm text-muted-foreground">
        Loading organizational intelligence…
      </div>
    );
  }

  const allowedRoles = new Set([
    "department-head",
    "hr-manager",
    "ceo",
    "admin",
  ]);
  if (!allowedRoles.has(user.role)) {
    return (
      <Surface className="mx-auto max-w-3xl p-8 text-center">
        <h1 className="text-lg font-semibold">Insights unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This view is not available for your workspace role.
        </p>
      </Surface>
    );
  }

  const departmentHeadScope =
    user.role === "department-head"
      ? departments.filter(
          (department) =>
            department.head.toLowerCase() === user.name.toLowerCase(),
        )
      : [];
  const scopeNames =
    user.role === "hr-manager"
      ? new Set(["HR"])
      : user.role === "department-head"
        ? new Set(departmentHeadScope.map((department) => department.name))
        : null;
  const tickets =
    scopeNames === null
      ? allTickets
      : allTickets.filter((ticket) => scopeNames.has(ticket.department));
  const visibleDepartments =
    scopeNames === null
      ? departments
      : departments.filter((department) => scopeNames.has(department.name));
  const departmentNames = [
    ...new Set([
      ...visibleDepartments.map((department) => department.name),
      ...tickets.map((ticket) => ticket.department),
    ]),
  ].sort((first, second) => first.localeCompare(second));
  const scopedLabel =
    user.role === "admin" || user.role === "ceo"
      ? "Organization-wide aggregate"
      : user.role === "hr-manager"
        ? "HR department only"
        : departmentHeadScope.length > 0
          ? departmentHeadScope.map((department) => department.name).join(", ")
          : "No department assigned";

  const activeTickets = tickets.filter((ticket) =>
    activeStatuses.has(ticket.status),
  );
  const completedTickets = tickets.filter((ticket) =>
    completeStatuses.has(ticket.status),
  );
  const atRiskTickets = activeTickets
    .map((ticket) => ({
      ticket,
      sla: getTicketSla(ticket, now, policies),
    }))
    .filter(
      ({ sla }) =>
        sla.status === "approaching" ||
        sla.status === "breached" ||
        sla.ageMs / sla.resolutionTargetMs >= 0.75,
    )
    .sort((first, second) => {
      const breachOrder =
        Number(second.sla.status === "breached") -
        Number(first.sla.status === "breached");
      return breachOrder || second.sla.ageMs - first.sla.ageMs;
    });
  const recurringCategories = getRecurringCategories(tickets);
  const trend = getTrendData(tickets, now);
  const departmentWorkloads = getDepartmentWorkloads(
    departmentNames,
    tickets,
    trend.start,
    trend.end,
  );
  const meanActive =
    departmentWorkloads.length > 0
      ? departmentWorkloads.reduce((sum, item) => sum + item.active, 0) /
        departmentWorkloads.length
      : 0;
  const highWorkloads = departmentWorkloads.filter(
    (department) =>
      department.active >= 2 && department.active > meanActive * 1.5,
  );
  const pendingCount = tickets.filter(
    (ticket) => ticket.status === "pending",
  ).length;
  const unassignedCount = activeTickets.filter(
    (ticket) => ticket.assignee === "Unassigned",
  ).length;
  const approachingCount = atRiskTickets.filter(
    ({ sla }) => sla.status === "approaching",
  ).length;
  const breachedCount = atRiskTickets.filter(
    ({ sla }) => sla.status === "breached",
  ).length;
  const periodCreated = tickets.filter(
    (ticket) =>
      Date.parse(ticket.createdAt) >= trend.start &&
      Date.parse(ticket.createdAt) < trend.end,
  ).length;
  const periodResolved = tickets.filter((ticket) => {
    const resolvedAt = getResolvedAt(ticket);
    return resolvedAt !== null && resolvedAt >= trend.start && resolvedAt < trend.end;
  }).length;
  const highestBacklog = [...departmentWorkloads].sort(
    (first, second) => second.active - first.active,
  )[0];

  function answerQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = question.toLowerCase();
    if (/recurr|repeat|common|category|pattern/.test(normalized)) {
      const top = recurringCategories[0];
      setAnswer(
        top
          ? `${top.category} is the most repeated category in the visible dataset (${top.count} tickets across ${top.departments.join(", ")}). Supporting references: ${top.ticketIds.join(", ")}. Category overlap does not establish a shared root cause.`
          : "No ticket category repeats in the currently visible dataset.",
      );
    } else if (/backlog|workload|department|load|busy/.test(normalized)) {
      setAnswer(
        highestBacklog
          ? `${highestBacklog.department} has the largest current active backlog (${highestBacklog.active} open, in-progress, or pending tickets) in this view. The mean is ${meanActive.toFixed(1)} active tickets per visible department. This is a queue comparison, not an employee performance measure.`
          : "There are no department ticket records in the currently visible dataset.",
      );
    } else if (/sla|delay|risk|deadline|breach/.test(normalized)) {
      setAnswer(
        `${atRiskTickets.length} active tickets are at risk under current mock SLA policies: ${approachingCount} approaching and ${breachedCount} breached. References: ${atRiskTickets.map(({ ticket }) => ticket.id).join(", ") || "none"}.`,
      );
    } else if (/week|trend|volume|resolution/.test(normalized)) {
      setAnswer(
        `During the latest sample week (${formatDate(trend.start)}–${formatDate(trend.end - 1)}), ${periodCreated} tickets were created and ${periodResolved} were resolved or closed. The four-week chart uses the latest ticket-data period.`,
      );
    } else {
      setAnswer(
        "Simulated intelligence can summarize repeated categories, department backlog, SLA risk, and recent ticket trends. Try one of the suggested questions.",
      );
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <section>
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          Management insights · simulated intelligence
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Organizational Intelligence
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Exact metrics from visible mock tickets with clearly labeled
          explanations. Insights support review and do not make operational
          decisions.
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          <Building2 className="size-3.5" />
          Data scope: {scopedLabel}
        </p>
      </section>

      {user.role === "department-head" && departmentHeadScope.length === 0 ? (
        <Surface className="p-5">
          <p className="text-sm font-medium">
            No department is linked to this mock user.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Department Head insights are limited to departments where the
            signed-in user is listed as department head.
          </p>
        </Surface>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Active tickets"
          value={activeTickets.length}
          detail="Open, in progress, or pending"
          tone="neutral"
        />
        <MetricCard
          label="SLA approaching"
          value={approachingCount}
          detail="Active tickets near a target"
          tone="warning"
        />
        <MetricCard
          label="SLA breached"
          value={breachedCount}
          detail="Active tickets past a target"
          tone="danger"
        />
        <MetricCard
          label="Resolved / closed"
          value={completedTickets.length}
          detail="Tickets in the visible dataset"
          tone="positive"
        />
      </section>

      <Surface>
        <SurfaceHeader
          title="Management daily digest"
          description={`Measured observations from ${formatDate(now)} · mock data only`}
        />
        <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DigestCard
            label="Important observations"
            icon={<BrainCircuit className="size-4" />}
            observation={`${activeTickets.length} active tickets; ${periodCreated} tickets created and ${periodResolved} resolved in the latest sample week.`}
            explanation="Counts are calculated from the visible ticket records and their dated status history."
          />
          <DigestCard
            label="Pending concerns"
            icon={<AlertTriangle className="size-4" />}
            observation={`${pendingCount} on-hold tickets · ${unassignedCount} active tickets without an assignee · ${atRiskTickets.length} active SLA risks.`}
            explanation="These are queue conditions requiring review, not judgments about individual staff."
          />
          <DigestCard
            label="Recurring issues"
            icon={<Ticket className="size-4" />}
            observation={
              recurringCategories[0]
                ? `${recurringCategories[0].category} appears in ${recurringCategories[0].count} visible tickets.`
                : "No recurring category found in the visible sample."
            }
            explanation="Possible explanation: category repetition may warrant a shared-cause review; the mock records do not prove one."
          />
          <DigestCard
            label="Workload highlight"
            icon={<TrendingUp className="size-4" />}
            observation={
              highWorkloads.length > 0
                ? highWorkloads
                    .map(
                      (item) =>
                        `${item.department}: ${item.active} active tickets`,
                    )
                    .join(" · ")
                : "No department exceeds the high-load threshold."
            }
            explanation={`Comparison threshold: more than 1.5× the visible department average (${meanActive.toFixed(1)} active tickets).`}
          />
        </div>
      </Surface>

      <section className="grid gap-6 xl:grid-cols-2">
        <Surface>
          <SurfaceHeader
            title="Repeated issue detection"
            description="Categories with multiple supporting tickets in the visible dataset."
          />
          {recurringCategories.length > 0 ? (
            <ul className="divide-y divide-border px-5">
              {recurringCategories.map((item) => (
                <li key={item.category} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-sm font-semibold">{item.category}</h2>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.count} tickets · Departments:{" "}
                        {item.departments.join(", ")}
                      </p>
                    </div>
                    <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700">
                      Repeated category
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Measured: supporting tickets {item.ticketIds.join(", ")}.
                    Category overlap is a signal to investigate, not proof of
                    a common cause.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">
              No category appears in more than one visible ticket.
            </p>
          )}
        </Surface>

        <Surface>
          <SurfaceHeader
            title="Workload imbalance"
            description="Department backlogs compared with the visible-department average."
          />
          {highWorkloads.length > 0 ? (
            <ul className="space-y-3 px-5 py-4">
              {highWorkloads.map((department) => (
                <li
                  key={department.department}
                  className="rounded-lg border border-amber-200 bg-amber-50/50 p-3"
                >
                  <p className="text-sm font-semibold">
                    {department.department}: {department.active} active tickets
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Above the calculated threshold of{" "}
                    {Math.max(2, meanActive * 1.5).toFixed(1)} (1.5× mean).
                    Current open / in-progress / pending counts:{" "}
                    {department.open} / {department.inProgress} /{" "}
                    {department.pending}.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-5 text-sm text-muted-foreground">
              No department exceeds 1.5× the visible-department mean with at
              least two active tickets.
            </p>
          )}
          <div className="overflow-x-auto border-t border-border">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-3 py-3 font-medium">Active backlog</th>
                  <th className="px-3 py-3 font-medium">4-week change</th>
                  <th className="px-5 py-3 font-medium">Open / progress / hold</th>
                </tr>
              </thead>
              <tbody>
                {departmentWorkloads.map((department) => (
                  <tr
                    key={department.department}
                    className="border-t border-border"
                  >
                    <td className="px-5 py-3 font-medium">
                      {department.department}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {department.active}
                    </td>
                    <td className="px-3 py-3 tabular-nums">
                      {formatChange(department.backlogChange)}
                    </td>
                    <td className="px-5 py-3 tabular-nums">
                      {department.open} / {department.inProgress} /{" "}
                      {department.pending}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Surface>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <TicketActivityChart
          data={trend.points}
          description={`Four sample weeks through ${formatDate(trend.end - 1)} · ticket created and resolution dates`}
        />
        <Surface>
          <SurfaceHeader
            title="Weekly company summary"
            description={`Latest sample week · ${formatDate(trend.start)} to ${formatDate(trend.end - 1)}`}
          />
          <div className="grid grid-cols-2 gap-3 p-4">
            <WeeklyStat label="Tickets created" value={periodCreated} />
            <WeeklyStat label="Tickets resolved / closed" value={periodResolved} />
            <WeeklyStat
              label="Net backlog change"
              value={formatChange(periodCreated - periodResolved)}
            />
            <WeeklyStat
              label="Active backlog"
              value={activeTickets.length}
            />
          </div>
          <div className="border-t border-border p-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase">
              Department workload snapshot
            </p>
            <ul className="mt-3 space-y-2">
              {departmentWorkloads
                .slice()
                .sort((first, second) => second.active - first.active)
                .slice(0, 5)
                .map((department) => (
                  <li
                    key={department.department}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="truncate">{department.department}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {department.active} active · {formatChange(department.backlogChange)} net
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        </Surface>
      </section>

      <Surface>
        <SurfaceHeader
          title="Delay risk prediction"
          description="Based on priority SLA targets, ticket age, SLA state, and assignment presence. No employee performance data is used."
        />
        {user.role === "ceo" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-muted/50 text-xs text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Department</th>
                  <th className="px-3 py-3 font-medium">At risk</th>
                  <th className="px-3 py-3 font-medium">Approaching</th>
                  <th className="px-5 py-3 font-medium">Breached</th>
                </tr>
              </thead>
              <tbody>
                {departmentNames.map((name) => {
                  const risk = atRiskTickets.filter(
                    ({ ticket }) => ticket.department === name,
                  );
                  return (
                    <tr key={name} className="border-t border-border">
                      <td className="px-5 py-3 font-medium">{name}</td>
                      <td className="px-3 py-3 tabular-nums">{risk.length}</td>
                      <td className="px-3 py-3 tabular-nums">
                        {
                          risk.filter(
                            ({ sla }) => sla.status === "approaching",
                          ).length
                        }
                      </td>
                      <td className="px-5 py-3 tabular-nums text-red-700">
                        {
                          risk.filter(({ sla }) => sla.status === "breached")
                            .length
                        }
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : atRiskTickets.length > 0 ? (
          <ul className="divide-y divide-border px-5">
            {atRiskTickets.map(({ ticket, sla }) => (
              <RiskTicket
                key={ticket.id}
                ticket={ticket}
                reasons={getRiskReasons(ticket, sla)}
                status={sla.status}
              />
            ))}
          </ul>
        ) : (
          <p className="p-5 text-sm text-muted-foreground">
            No active ticket currently meets the SLA risk criteria.
          </p>
        )}
      </Surface>

      <AskCompanyData
        question={question}
        answer={answer}
        onQuestionChange={setQuestion}
        onSubmit={answerQuestion}
      />
      <p className="text-center text-xs text-muted-foreground">
        Simulated intelligence · Exact counts from mock data · Human review required
      </p>
    </div>
  );
}

function getRecurringCategories(tickets: MockTicket[]) {
  const groups = new Map<string, MockTicket[]>();
  for (const ticket of tickets) {
    const group = groups.get(ticket.category) ?? [];
    group.push(ticket);
    groups.set(ticket.category, group);
  }
  return [...groups.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([category, group]) => ({
      category,
      count: group.length,
      departments: [...new Set(group.map((ticket) => ticket.department))].sort(),
      ticketIds: group.map((ticket) => ticket.id).sort(),
    }))
    .sort(
      (first, second) =>
        second.count - first.count ||
        first.category.localeCompare(second.category),
    );
}

function getTrendData(tickets: MockTicket[], now: number) {
  const dates = tickets.flatMap((ticket) => [
    Date.parse(ticket.createdAt),
    ...(getResolvedAt(ticket) === null ? [] : [getResolvedAt(ticket)!]),
  ]);
  const latestDate = dates.length > 0 ? Math.max(...dates) : now;
  const latestWeekStart = getWeekStart(latestDate);
  const start = latestWeekStart - 3 * 7 * 24 * 60 * 60 * 1000;
  const end = latestWeekStart + 7 * 24 * 60 * 60 * 1000;
  const points: ActivityPoint[] = Array.from({ length: 4 }, (_, index) => {
    const weekStart = start + index * 7 * 24 * 60 * 60 * 1000;
    const weekEnd = weekStart + 7 * 24 * 60 * 60 * 1000;
    return {
      date: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(weekStart),
      opened: tickets.filter((ticket) => {
        const createdAt = Date.parse(ticket.createdAt);
        return createdAt >= weekStart && createdAt < weekEnd;
      }).length,
      resolved: tickets.filter((ticket) => {
        const resolvedAt = getResolvedAt(ticket);
        return resolvedAt !== null && resolvedAt >= weekStart && resolvedAt < weekEnd;
      }).length,
    };
  });
  return { points, start, end };
}

function getDepartmentWorkloads(
  departmentNames: string[],
  tickets: MockTicket[],
  periodStart: number,
  periodEnd: number,
) {
  return departmentNames.map((department) => {
    const departmentTickets = tickets.filter(
      (ticket) => ticket.department === department,
    );
    const open = departmentTickets.filter(
      (ticket) => ticket.status === "open",
    ).length;
    const inProgress = departmentTickets.filter(
      (ticket) => ticket.status === "in_progress",
    ).length;
    const pending = departmentTickets.filter(
      (ticket) => ticket.status === "pending",
    ).length;
    const openedInPeriod = departmentTickets.filter((ticket) => {
      const createdAt = Date.parse(ticket.createdAt);
      return createdAt >= periodStart && createdAt < periodEnd;
    }).length;
    const resolvedInPeriod = departmentTickets.filter((ticket) => {
      const resolvedAt = getResolvedAt(ticket);
      return (
        resolvedAt !== null &&
        resolvedAt >= periodStart &&
        resolvedAt < periodEnd
      );
    }).length;
    return {
      department,
      open,
      inProgress,
      pending,
      active: open + inProgress + pending,
      backlogChange: openedInPeriod - resolvedInPeriod,
    };
  });
}

function getResolvedAt(ticket: MockTicket) {
  const completion = ticket.activity
    ?.filter(
      (activity) =>
        activity.type === "status" &&
        /(?:to|set to) (?:Resolved|Closed)$/i.test(activity.message),
    )
    .sort(
      (first, second) =>
        Date.parse(second.createdAt) - Date.parse(first.createdAt),
    )[0];
  if (completion) return Date.parse(completion.createdAt);
  return completeStatuses.has(ticket.status)
    ? Date.parse(ticket.createdAt)
    : null;
}

function getWeekStart(timestamp: number) {
  const date = new Date(timestamp);
  const weekday = date.getUTCDay();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - ((weekday + 6) % 7));
  return date.getTime();
}

function getRiskReasons(
  ticket: MockTicket,
  sla: ReturnType<typeof getTicketSla>,
) {
  const reasons: string[] = [];
  if (sla.responseStatus === "breached") {
    reasons.push("Response target has passed");
  } else if (sla.responseStatus === "approaching") {
    reasons.push("Response target is near");
  }
  if (sla.resolutionStatus === "breached") {
    reasons.push("Resolution target has passed");
  } else if (sla.resolutionStatus === "approaching") {
    reasons.push("Resolution time is near its target");
  }
  if (sla.ageMs / sla.resolutionTargetMs >= 0.75) {
    reasons.push(
      `${Math.floor((sla.ageMs / sla.resolutionTargetMs) * 100)}% of resolution target elapsed`,
    );
  }
  if (ticket.assignee === "Unassigned") {
    reasons.push("No assignee recorded");
  }
  return reasons;
}

function RiskTicket({
  ticket,
  reasons,
  status,
}: {
  ticket: MockTicket;
  reasons: string[];
  status: string;
}) {
  return (
    <li className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p className="text-sm font-semibold">
          {ticket.id} · {priorityLabels[ticket.priority]} · {status}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {ticket.department} · {ticket.assignee === "Unassigned" ? "Unassigned" : "Assigned"}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Reason: {reasons.join("; ")}
        </p>
      </div>
      <a
        href={`/tickets/${ticket.id}`}
        className="shrink-0 text-sm font-medium text-primary hover:underline"
      >
        View ticket
      </a>
    </li>
  );
}

function AskCompanyData({
  question,
  answer,
  onQuestionChange,
  onSubmit,
}: {
  question: string;
  answer: string;
  onQuestionChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <Surface>
      <SurfaceHeader
        title="Ask company data"
        description="Choose a suggested question or enter a question about visible ticket data."
      />
      <form className="space-y-3 p-4 sm:p-5" onSubmit={onSubmit}>
        <label className="block">
          <span className="sr-only">Suggested questions</span>
          <select
            value=""
            onChange={(event) => {
              if (event.target.value) onQuestionChange(event.target.value);
            }}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="">Choose a suggested question</option>
            {suggestedQuestions.map((suggestion) => (
              <option key={suggestion} value={suggestion}>
                {suggestion}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={question}
            onChange={(event) => onQuestionChange(event.target.value)}
            placeholder="Ask about recurring issues, backlog, SLA risk, or trends..."
            aria-label="Ask about company ticket data"
            required
            className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <CircleHelp className="size-4" />
            Ask simulated data
          </button>
        </div>
      </form>
      {answer ? (
        <div className="border-t border-border bg-muted/30 p-4 sm:p-5">
          <p className="flex items-center gap-2 text-xs font-semibold text-primary uppercase">
            <Lightbulb className="size-4" />
            Simulated intelligence · Mock response
          </p>
          <p className="mt-2 text-sm leading-6">{answer}</p>
        </div>
      ) : null}
    </Surface>
  );
}

function MetricCard({
  label,
  value,
  detail,
  tone,
}: {
  label: string;
  value: number;
  detail: string;
  tone: "neutral" | "warning" | "danger" | "positive";
}) {
  return (
    <Surface className="p-5">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p
        className={`mt-3 text-2xl font-semibold tabular-nums ${
          tone === "danger"
            ? "text-red-700"
            : tone === "warning"
              ? "text-amber-800"
              : tone === "positive"
                ? "text-emerald-700"
                : ""
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </Surface>
  );
}

function DigestCard({
  label,
  icon,
  observation,
  explanation,
}: {
  label: string;
  icon: ReactNode;
  observation: string;
  explanation: string;
}) {
  return (
    <article className="rounded-lg border border-border bg-background p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <span className="text-primary">{icon}</span>
        {label}
      </h2>
      <p className="mt-3 text-sm leading-5">{observation}</p>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">
        {explanation}
      </p>
    </article>
  );
}

function WeeklyStat({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function formatChange(value: number) {
  return value > 0 ? `+${value}` : String(value);
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(timestamp);
}
