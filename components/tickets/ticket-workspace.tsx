"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDot,
  Clock3,
  MessageSquare,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import { TicketStatusBadge } from "@/components/tickets/ticket-status-badge";
import { TicketSlaPanel } from "@/components/sla/ticket-sla-panel";
import {
  getMockSessionSnapshot,
  getMockRoleLabel,
  parseMockUserSnapshot,
  subscribeToMockSession,
} from "@/lib/mock/auth";
import {
  addMockTicketComment,
  getMockTicketsSnapshot,
  parseMockTicketsSnapshot,
  subscribeToMockTickets,
  updateMockTicket,
  escalationLevelLabel,
  type MockTicket,
  type TicketActivity,
} from "@/lib/mock/tickets";
import {
  getMockDepartmentsSnapshot,
  parseMockDepartmentsSnapshot,
  subscribeToMockDepartments,
} from "@/lib/mock/departments";
import type { TicketStatus } from "@/lib/types/dashboard";
import { cn } from "@/lib/utils";

const workflowStatuses: Array<{ value: TicketStatus; label: string }> = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "pending", label: "On Hold" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const roleCanManage = new Set([
  "support-team",
  "department-head",
  "hr-manager",
  "admin",
]);

export function TicketWorkspace({ ticketId }: { ticketId: string }) {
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
  const ticket = parseMockTicketsSnapshot(ticketsSnapshot).find(
    (item) => item.id === ticketId,
  );
  const departmentsSnapshot = useSyncExternalStore(
    subscribeToMockDepartments,
    getMockDepartmentsSnapshot,
    () => "[]",
  );
  const departments = parseMockDepartmentsSnapshot(departmentsSnapshot);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [escalationDialogOpen, setEscalationDialogOpen] = useState(false);
  const canManage = Boolean(user && roleCanManage.has(user.role));
  const isRequester = Boolean(
    user &&
      ticket &&
      (ticket.requester.toLowerCase() === user.name.toLowerCase() ||
        ticket.requester.toLowerCase() === user.email.toLowerCase()),
  );

  function applyUpdate(
    update:
      | { type: "status"; status: TicketStatus }
      | { type: "assignment"; department: string; assignee: string }
      | {
          type: "escalation";
          level: 1 | 2 | 3;
          assignedTo: string;
          reason: string;
        }
      | {
          type: "progress";
          progress: NonNullable<MockTicket["progress"]>;
        },
  ) {
    if (!user) return;
    setError("");
    setNotice("");
    const result = updateMockTicket(ticketId, user.name, update);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setNotice("Ticket workflow updated.");
  }

  function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    const formData = new FormData(event.currentTarget);
    const body = String(formData.get("comment") ?? "").trim();
    if (body.length < 2) {
      setError("Enter a reply before posting.");
      return;
    }
    const result = addMockTicketComment(
      ticketId,
      user.name,
      getMockRoleLabel(user.role),
      body,
    );
    if (!result.success) {
      setError(result.error);
      return;
    }
    event.currentTarget.reset();
    setError("");
    setNotice("Reply added to the conversation.");
  }

  function submitProgress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;

    const formData = new FormData(event.currentTarget);
    const percentage = Number(formData.get("percentage"));
    if (!Number.isInteger(percentage) || percentage < 0 || percentage > 100) {
      setError("Progress must be a whole number between 0 and 100.");
      return;
    }
    applyUpdate({
      type: "progress",
      progress: {
        percentage,
        blockers: String(formData.get("blockers") ?? "").trim(),
        expectedCompletionDate: String(
          formData.get("expectedCompletionDate") ?? "",
        ),
      },
    });
  }

  function submitEscalation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !ticket || !canManage || nextEscalationLevel === null) return;
    const formData = new FormData(event.currentTarget);
    const result = updateMockTicket(ticketId, user.name, {
      type: "escalation",
      level: nextEscalationLevel,
      assignedTo: String(formData.get("assignedTo") ?? ""),
      reason: String(formData.get("reason") ?? ""),
    });
    if (!result.success) {
      setError(result.error);
      return;
    }
    setError("");
    setNotice("Ticket escalation recorded.");
    setEscalationDialogOpen(false);
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl py-10 text-sm text-muted-foreground">
        Loading ticket…
      </div>
    );
  }

  if (!ticket || (user.role === "user" && !isRequester)) {
    return (
      <div className="mx-auto max-w-7xl">
        <Link
          href={user.role === "user" ? "/my-tickets" : "/tickets"}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to tickets
        </Link>
        <Surface className="mt-6 p-8 text-center">
          <h1 className="text-lg font-semibold">Ticket unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This ticket could not be found in the mock workspace.
          </p>
        </Surface>
      </div>
    );
  }

  const progress = ticket.progress ?? {
    percentage: ticket.status === "resolved" || ticket.status === "closed" ? 100 : 0,
    blockers: "",
    expectedCompletionDate: "",
  };
  const canReply = user.role !== "user" || isRequester;
  const lastActivity = [...(ticket.activity ?? [])].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );
  const assignedDepartment = departments.find(
    (department) => department.name === ticket.department,
  );
  const currentEscalationLevel = ticket.escalationLevel ?? 0;
  const nextEscalationLevel =
    currentEscalationLevel === 0
      ? 1
      : currentEscalationLevel === 1
        ? 2
        : currentEscalationLevel === 2
          ? 3
          : null;

  return (
    <div className="mx-auto flex w-full max-w-7xl min-w-0 flex-col gap-6">
      <div>
        <Link
          href={user.role === "user" ? "/my-tickets" : "/tickets"}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back to tickets
        </Link>
        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              {ticket.id} · {ticket.category}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              {ticket.subject}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <TicketStatusBadge status={ticket.status} />
            <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
              {ticket.priority.charAt(0).toUpperCase() +
                ticket.priority.slice(1)}{" "}
              priority
            </span>
          </div>
        </div>
      </div>

      {notice ? (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800"
        >
          {notice}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
        >
          {error}
        </p>
      ) : null}

      <div className="grid min-w-0 gap-6 xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-6 xl:col-span-2">
          <Surface>
            <SurfaceHeader
              title="Ticket details"
              description="Request information and current ownership."
            />
            <div className="space-y-5 p-5">
              <p className="whitespace-pre-wrap text-sm leading-6 text-foreground">
                {ticket.description}
              </p>
              <dl className="grid gap-x-6 gap-y-4 rounded-lg border border-border bg-background p-4 sm:grid-cols-2">
                <TicketField label="Requester" value={ticket.requester} />
                <TicketField label="Department" value={ticket.department} />
                <TicketField label="Priority" value={ticket.priority} />
                <TicketField label="Assignee" value={ticket.assignee} />
                <TicketField
                  label="Created"
                  value={formatDateTime(ticket.createdAt)}
                />
                <TicketField
                  label="Last updated"
                  value={formatDateTime(lastActivity[0]?.createdAt ?? ticket.createdAt)}
                />
                <TicketField label="Status" value={statusLabel(ticket.status)} />
                <TicketField label="Ticket ID" value={ticket.id} />
              </dl>
              {ticket.attachments.length > 0 ? (
                <div>
                  <h3 className="text-sm font-medium">Attachments</h3>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {ticket.attachments.map((file) => (
                      <li
                        key={file}
                        className="rounded-md bg-muted px-2.5 py-1.5 text-xs text-muted-foreground"
                      >
                        {file}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </Surface>

          <Surface>
            <SurfaceHeader
              title="Conversation"
              description="Replies from the requester and support team."
            />
            <div className="space-y-4 p-5">
              {(ticket.comments ?? []).length === 0 ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                  No replies yet. Start the conversation below.
                </p>
              ) : (
                <div className="space-y-4">
                  {ticket.comments?.map((comment) => (
                    <article
                      key={comment.id}
                      className="flex gap-3 rounded-lg border border-border bg-background p-4"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
                        <UserRound className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-1">
                          <p className="text-sm font-medium">
                            {comment.author}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              {comment.role}
                            </span>
                          </p>
                          <time
                            dateTime={comment.createdAt}
                            className="text-xs text-muted-foreground"
                          >
                            {formatDateTime(comment.createdAt)}
                          </time>
                        </div>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                          {comment.body}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              {canReply ? (
                <form onSubmit={submitComment} className="space-y-3">
                  <label
                    htmlFor="reply"
                    className="block text-sm font-medium"
                  >
                    Add a reply
                  </label>
                  <textarea
                    id="reply"
                    name="comment"
                    required
                    minLength={2}
                    maxLength={2000}
                    rows={3}
                    placeholder="Write an update or ask a follow-up question..."
                    className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2.5 text-sm leading-6 outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" className="gap-2">
                      <MessageSquare className="size-4" />
                      Post reply
                    </Button>
                  </div>
                </form>
              ) : null}
            </div>
          </Surface>
          <TicketSlaPanel ticket={ticket} />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Surface>
            <SurfaceHeader
              title="Escalation"
              description="Escalation decisions are saved to this ticket's mock history."
            />
            <div className="space-y-4 p-5">
              <p className="text-sm font-medium">
                {escalationLevelLabel(ticket.escalationLevel ?? 0)}
              </p>
              {canManage && nextEscalationLevel !== null ? (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setError("");
                    setEscalationDialogOpen(true);
                  }}
                >
                  <AlertTriangle className="size-4" />
                  Escalate to level {nextEscalationLevel}
                </Button>
              ) : null}
              {(ticket.escalationHistory ?? []).length > 0 ? (
                <ol className="space-y-3 border-t border-border pt-4">
                  {[...(ticket.escalationHistory ?? [])]
                    .reverse()
                    .map((item, index) => (
                      <li
                        key={`${item.createdAt}-${item.level}-${index}`}
                        className="text-xs"
                      >
                        <span className="block font-medium">
                          {escalationLevelLabel(item.level)}
                        </span>
                        <span className="mt-1 block text-muted-foreground">
                          Assigned to {item.assignedTo} · {item.actor} ·{" "}
                          {formatDateTime(item.createdAt)}
                        </span>
                        <span className="mt-1 block text-muted-foreground">
                          Reason: {item.reason}
                        </span>
                      </li>
                    ))}
                </ol>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No escalation history.
                </p>
              )}
            </div>
          </Surface>
          <Surface>
            <SurfaceHeader
              title="Workflow"
              description={
                canManage
                  ? "Update ticket status and ownership."
                  : "Current status and ownership."
              }
            />
            <div className="space-y-5 p-5">
              <div>
                <label
                  htmlFor="ticket-status"
                  className="mb-2 block text-sm font-medium"
                >
                  Status
                </label>
                {canManage ? (
                  <select
                    id="ticket-status"
                    value={ticket.status}
                    onChange={(event) =>
                      applyUpdate({
                        type: "status",
                        status: event.target.value as TicketStatus,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {workflowStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <TicketStatusBadge status={ticket.status} />
                )}
              </div>

              {canManage ? (
                <div>
                  <label
                    htmlFor="ticket-department"
                    className="mb-2 block text-sm font-medium"
                  >
                    Department
                  </label>
                  <select
                    id="ticket-department"
                    value={ticket.department}
                    onChange={(event) => {
                      const department = departments.find(
                        (item) => item.name === event.target.value,
                      );
                      const assignee = department?.members.some(
                        (member) => member.name === ticket.assignee,
                      )
                        ? ticket.assignee
                        : "Unassigned";
                      applyUpdate({
                        type: "assignment",
                        department: event.target.value,
                        assignee,
                      });
                    }}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {!departments.some(
                      (item) => item.name === ticket.department,
                    ) ? (
                      <option value={ticket.department}>
                        {ticket.department}
                      </option>
                    ) : null}
                    {departments.map((department) => (
                      <option key={department.id} value={department.name}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                  <label
                    htmlFor="ticket-assignee"
                    className="mt-4 mb-2 block text-sm font-medium"
                  >
                    Team member
                  </label>
                  <select
                    id="ticket-assignee"
                    value={ticket.assignee}
                    onChange={(event) =>
                      applyUpdate({
                        type: "assignment",
                        department: ticket.department,
                        assignee: event.target.value,
                      })
                    }
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {ticket.assignee !== "Unassigned" &&
                    !assignedDepartment?.members.some(
                      (member) => member.name === ticket.assignee,
                    ) ? (
                      <option value={ticket.assignee}>{ticket.assignee}</option>
                    ) : null}
                    {assignedDepartment?.members.map((member) => (
                        <option key={member.id} value={member.name}>
                          {member.name}
                        </option>
                    ))}
                  </select>
                </div>
              ) : (
                <TicketField label="Assignee" value={ticket.assignee} />
              )}

              {canManage ? (
                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  {ticket.status !== "resolved" &&
                  ticket.status !== "closed" ? (
                    <Button
                      type="button"
                      className="gap-2"
                      onClick={() =>
                        applyUpdate({ type: "status", status: "resolved" })
                      }
                    >
                      <Check className="size-4" />
                      Resolve ticket
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      className="gap-2"
                      onClick={() =>
                        applyUpdate({ type: "status", status: "open" })
                      }
                    >
                      <ArrowRight className="size-4" />
                      Reopen ticket
                    </Button>
                  )}
                  {ticket.status !== "closed" ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        applyUpdate({ type: "status", status: "closed" })
                      }
                    >
                      Close
                    </Button>
                  ) : null}
                </div>
              ) : user.role === "user" &&
                (ticket.status === "resolved" ||
                  ticket.status === "closed") ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    applyUpdate({ type: "status", status: "open" })
                  }
                >
                  Reopen ticket
                </Button>
              ) : null}
            </div>
          </Surface>

          <Surface>
            <SurfaceHeader
              title="Progress update"
              description="Track completion, blockers, and expected delivery."
            />
            {canManage ? (
              <form
                key={`${ticket.id}-${progress.percentage}-${progress.expectedCompletionDate}`}
                onSubmit={submitProgress}
                className="space-y-4 p-5"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label
                      htmlFor="percentage"
                      className="text-sm font-medium"
                    >
                      Completion
                    </label>
                    <span className="text-sm font-semibold tabular-nums">
                      {progress.percentage}%
                    </span>
                  </div>
                  <input
                    id="percentage"
                    name="percentage"
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    defaultValue={progress.percentage}
                    className="w-full accent-primary"
                  />
                </div>
                <div>
                  <label
                    htmlFor="blockers"
                    className="mb-2 block text-sm font-medium"
                  >
                    Blockers
                  </label>
                  <textarea
                    id="blockers"
                    name="blockers"
                    rows={3}
                    maxLength={500}
                    defaultValue={progress.blockers}
                    placeholder="Add blockers or enter none"
                    className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>
                <div>
                  <label
                    htmlFor="expectedCompletionDate"
                    className="mb-2 block text-sm font-medium"
                  >
                    Expected completion
                  </label>
                  <input
                    id="expectedCompletionDate"
                    name="expectedCompletionDate"
                    type="date"
                    defaultValue={progress.expectedCompletionDate}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  />
                </div>
                <Button type="submit" variant="outline" className="w-full">
                  Save progress
                </Button>
              </form>
            ) : (
              <div className="space-y-4 p-5">
                <div>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-muted-foreground">Completion</span>
                    <span className="font-medium tabular-nums">
                      {progress.percentage}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Ticket completion"
                    aria-valuenow={progress.percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${progress.percentage}%` }}
                    />
                  </div>
                </div>
                <TicketField
                  label="Blockers"
                  value={progress.blockers || "None reported"}
                />
                <TicketField
                  label="Expected completion"
                  value={
                    progress.expectedCompletionDate
                      ? formatDate(progress.expectedCompletionDate)
                      : "Not set"
                  }
                />
              </div>
            )}
          </Surface>

          <Surface>
            <SurfaceHeader
              title="Activity"
              description="Ticket history and workflow changes."
            />
            <ol className="space-y-4 p-5">
              {lastActivity.map((item, index) => (
                <ActivityItem
                  key={item.id}
                  item={item}
                  isLast={index === lastActivity.length - 1}
                />
              ))}
            </ol>
          </Surface>
        </div>
      </div>
      {escalationDialogOpen && nextEscalationLevel !== null ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="escalation-dialog-title"
            className="w-full max-w-lg rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl"
          >
            <h2 id="escalation-dialog-title" className="text-lg font-semibold">
              Escalate to Level {nextEscalationLevel}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Record who will take the escalation and why it is being raised.
            </p>
            <form className="mt-5 flex flex-col gap-4" onSubmit={submitEscalation}>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Assigned person
                <select
                  name="assignedTo"
                  required
                  defaultValue=""
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="" disabled>
                    Select a team member
                  </option>
                  {assignedDepartment?.members.map((member) => (
                    <option key={member.id} value={member.name}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Escalation reason
                <textarea
                  name="reason"
                  required
                  minLength={3}
                  maxLength={500}
                  rows={3}
                  placeholder="Describe why this ticket needs escalation"
                  className="resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </label>
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEscalationDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Record escalation</Button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
      <p className="text-center text-xs text-muted-foreground">
        Mock ticket workflow · Changes are stored in this browser only.
      </p>
    </div>
  );
}

function TicketField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium capitalize">{value}</dd>
    </div>
  );
}

function ActivityItem({
  item,
  isLast,
}: {
  item: TicketActivity;
  isLast: boolean;
}) {
  return (
    <li className="relative flex gap-3">
      {!isLast ? (
        <span className="absolute top-8 bottom-[-1rem] left-3.5 border-l border-border" />
      ) : null}
      <span
        className={cn(
          "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full",
          item.type === "status"
            ? "bg-blue-50 text-blue-700"
            : item.type === "assigned"
              ? "bg-violet-50 text-violet-700"
              : item.type === "escalation"
                ? "bg-amber-50 text-amber-800"
              : item.type === "progress"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-muted text-muted-foreground",
        )}
      >
        {item.type === "status" ? (
          <CircleDot className="size-3.5" />
        ) : item.type === "assigned" ? (
          <UserRound className="size-3.5" />
        ) : item.type === "progress" ? (
          <Check className="size-3.5" />
        ) : item.type === "escalation" ? (
          <AlertTriangle className="size-3.5" />
        ) : item.type === "comment" ? (
          <MessageSquare className="size-3.5" />
        ) : (
          <Clock3 className="size-3.5" />
        )}
      </span>
      <div className="min-w-0 flex-1 pb-1">
        <p className="text-sm font-medium">{item.message}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {item.actor} · {formatDateTime(item.createdAt)}
        </p>
      </div>
    </li>
  );
}

function statusLabel(status: TicketStatus) {
  return workflowStatuses.find((item) => item.value === status)?.label ?? status;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(
    new Date(`${value}T00:00:00`),
  );
}
