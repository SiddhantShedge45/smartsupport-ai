"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Mail,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import { TicketStatusBadge } from "@/components/tickets/ticket-status-badge";
import {
  createMockDepartment,
  createMockTeamMember,
  getMockDepartmentsSnapshot,
  parseMockDepartmentsSnapshot,
  subscribeToMockDepartments,
  type MockDepartment,
} from "@/lib/mock/departments";
import {
  getMockTicketsSnapshot,
  parseMockTicketsSnapshot,
  subscribeToMockTickets,
  type MockTicket,
} from "@/lib/mock/tickets";
import type { TicketStatus } from "@/lib/types/dashboard";

const activeStatuses = new Set<TicketStatus>(["open", "in_progress", "pending"]);
const resolvedStatuses = new Set<TicketStatus>(["resolved", "closed"]);

export function DepartmentManagement() {
  const departmentSnapshot = useSyncExternalStore(
    subscribeToMockDepartments,
    getMockDepartmentsSnapshot,
    () => "[]",
  );
  const departments = parseMockDepartmentsSnapshot(departmentSnapshot);
  const ticketSnapshot = useSyncExternalStore(
    subscribeToMockTickets,
    getMockTicketsSnapshot,
    () => "[]",
  );
  const tickets = parseMockTicketsSnapshot(ticketSnapshot);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [dialog, setDialog] = useState<"department" | "member" | null>(null);
  const [formError, setFormError] = useState("");

  const selectedDepartment =
    departments.find((department) => department.id === selectedId) ?? null;
  const normalizedQuery = query.trim().toLowerCase();
  const filteredDepartments = departments.filter((department) => {
    const matchesQuery =
      !normalizedQuery ||
      [department.name, department.head, ...department.members.map((member) => member.name)]
        .some((value) => value.toLowerCase().includes(normalizedQuery));
    return (
      matchesQuery &&
      (departmentFilter === "all" || department.id === departmentFilter)
    );
  });

  function openDialog(nextDialog: "department" | "member") {
    setFormError("");
    setDialog(nextDialog);
  }

  function handleAddDepartment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = createMockDepartment(
      String(formData.get("name") ?? ""),
      String(formData.get("head") ?? ""),
    );
    if (!result.success) {
      setFormError(result.error);
      return;
    }
    setSelectedId(result.department.id);
    setDialog(null);
  }

  function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const result = createMockTeamMember(
      String(formData.get("departmentId") ?? ""),
      {
        name: String(formData.get("name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        title: String(formData.get("title") ?? "").trim(),
      },
    );
    if (!result.success) {
      setFormError(result.error);
      return;
    }
    setSelectedId(result.department.id);
    setDialog(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      {selectedDepartment ? (
        <DepartmentDetail
          department={selectedDepartment}
          tickets={tickets.filter(
            (ticket) => ticket.department === selectedDepartment.name,
          )}
          onBack={() => setSelectedId(null)}
          onAddMember={() => openDialog("member")}
        />
      ) : (
        <>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wide text-primary uppercase">
                Workspace management
              </p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight">
                Teams &amp; Departments
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Manage teams, department leads, and ticket workload. Mock data only.
              </p>
            </div>
            <Button onClick={() => openDialog("department")}>
              <Plus />
              Add department
            </Button>
          </div>

          <Surface>
            <SurfaceHeader
              title="Departments"
              description="Select a department to review its team and assigned tickets."
            />
            <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-2">
              <label className="relative min-w-0">
                <span className="sr-only">Search departments and team members</span>
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search departments or team members..."
                  className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </label>
              <label>
                <span className="sr-only">Filter by department</span>
                <select
                  value={departmentFilter}
                  onChange={(event) => setDepartmentFilter(event.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="all">All departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredDepartments.map((department) => (
                <DepartmentCard
                  key={department.id}
                  department={department}
                  tickets={tickets.filter(
                    (ticket) => ticket.department === department.name,
                  )}
                  onClick={() => setSelectedId(department.id)}
                />
              ))}
              {filteredDepartments.length === 0 ? (
                <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
                  No departments match your search or filter.
                </p>
              ) : null}
            </div>
          </Surface>
        </>
      )}
      {dialog ? (
        <FormDialog
          kind={dialog}
          departments={departments}
          error={formError}
          onClose={() => setDialog(null)}
          onSubmit={dialog === "department" ? handleAddDepartment : handleAddMember}
        />
      ) : null}
    </div>
  );
}

function DepartmentCard({
  department,
  tickets,
  onClick,
}: {
  department: MockDepartment;
  tickets: MockTicket[];
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl border border-border bg-card p-4 text-left shadow-sm transition hover:border-primary/40 hover:shadow focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Building2 className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{department.name}</span>
          <span className="mt-1 block text-xs text-muted-foreground">
            Head: {department.head}
          </span>
        </span>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-border pt-4">
        <Metric label="Team members" value={department.members.length} />
        <Metric
          label="Open tickets"
          value={tickets.filter((ticket) => activeStatuses.has(ticket.status)).length}
        />
        <Metric
          label="Resolved"
          value={tickets.filter((ticket) => resolvedStatuses.has(ticket.status)).length}
        />
      </div>
    </button>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <span className="min-w-0">
      <span className="block text-lg font-semibold tabular-nums">{value}</span>
      <span className="block text-xs leading-4 text-muted-foreground">{label}</span>
    </span>
  );
}

function DepartmentDetail({
  department,
  tickets,
  onBack,
  onAddMember,
}: {
  department: MockDepartment;
  tickets: MockTicket[];
  onBack: () => void;
  onAddMember: () => void;
}) {
  return (
    <>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Button variant="ghost" className="-ml-2 mb-2" onClick={onBack}>
            <ArrowLeft />
            All departments
          </Button>
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">
            Department
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            {department.name}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Department head: {department.head} · {department.members.length} team{" "}
            {department.members.length === 1 ? "member" : "members"}
          </p>
        </div>
        <Button onClick={onAddMember}>
          <Plus />
          Add team member
        </Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Surface>
          <SurfaceHeader
            title="Team members"
            description={`People assigned to ${department.name}.`}
          />
          <ul className="divide-y divide-border">
            {department.members.map((member) => (
              <li key={member.id} className="flex items-center gap-3 px-5 py-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
                  {member.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0] ?? "")
                    .join("")
                    .toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {member.name}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {member.title}
                  </span>
                </span>
                <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                  <Mail className="size-3.5" />
                  {member.email}
                </span>
              </li>
            ))}
          </ul>
        </Surface>

        <Surface>
          <SurfaceHeader
            title="Assigned tickets"
            description="Tickets currently assigned to this department."
          />
          {tickets.length > 0 ? (
            <ul className="divide-y divide-border">
              {tickets.map((ticket) => (
                <li
                  key={ticket.id}
                  className="flex min-w-0 items-center gap-3 px-5 py-4"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Users className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/tickets/${ticket.id}`}
                      className="block truncate text-sm font-medium text-primary hover:underline"
                    >
                      {ticket.subject}
                    </Link>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {ticket.id} · Assigned to {ticket.assignee}
                    </span>
                  </span>
                  <TicketStatusBadge status={ticket.status} />
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium">No tickets assigned</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Department tickets will appear here when assigned.
              </p>
            </div>
          )}
        </Surface>
      </div>
    </>
  );
}

function FormDialog({
  kind,
  departments,
  error,
  onClose,
  onSubmit,
}: {
  kind: "department" | "member";
  departments: MockDepartment[];
  error: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const isDepartmentForm = kind === "department";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-dialog-title"
        className="w-full max-w-lg rounded-xl border border-border bg-card p-5 text-card-foreground shadow-xl"
      >
        <h2 id="team-dialog-title" className="text-lg font-semibold">
          {isDepartmentForm ? "Add department" : "Add team member"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {isDepartmentForm
            ? "Create a department and assign its department head."
            : "Add a team member to a department."}
        </p>
        <form className="mt-5 flex flex-col gap-4" onSubmit={onSubmit}>
          {isDepartmentForm ? (
            <>
              <FormField label="Department name" name="name" required />
              <FormField label="Department head" name="head" required />
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Department
                <select
                  name="departmentId"
                  required
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </select>
              </label>
              <FormField label="Full name" name="name" required />
              <FormField
                label="Email"
                name="email"
                type="email"
                required
              />
              <FormField label="Job title" name="title" required />
            </>
          )}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="mt-1 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">
              {isDepartmentForm ? "Create department" : "Add member"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}

function FormField({
  label,
  name,
  type = "text",
  required = false,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </label>
  );
}
