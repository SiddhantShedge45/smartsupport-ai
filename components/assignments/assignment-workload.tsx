"use client";

import { useState, useSyncExternalStore } from "react";
import { AlertTriangle, Building2, Users } from "lucide-react";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import {
  getMockDepartmentsSnapshot,
  parseMockDepartmentsSnapshot,
  subscribeToMockDepartments,
} from "@/lib/mock/departments";
import {
  getMockTicketsSnapshot,
  parseMockTicketsSnapshot,
  subscribeToMockTickets,
} from "@/lib/mock/tickets";
import {
  getActiveTicketThresholdSnapshot,
  parseActiveTicketThreshold,
  saveActiveTicketThreshold,
  subscribeToActiveTicketThreshold,
} from "@/lib/mock/workload";
import type { TicketStatus } from "@/lib/types/dashboard";

const resolvedStatuses = new Set<TicketStatus>(["resolved", "closed"]);

export function AssignmentWorkload() {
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
  const thresholdSnapshot = useSyncExternalStore(
    subscribeToActiveTicketThreshold,
    getActiveTicketThresholdSnapshot,
    () => "3",
  );
  const threshold = parseActiveTicketThreshold(thresholdSnapshot);
  const [thresholdError, setThresholdError] = useState("");

  const employeeDepartments = new Map<string, Set<string>>();
  for (const department of departments) {
    for (const member of department.members) {
      const memberDepartments =
        employeeDepartments.get(member.name) ?? new Set<string>();
      memberDepartments.add(department.name);
      employeeDepartments.set(member.name, memberDepartments);
    }
  }
  for (const ticket of tickets) {
    if (
      ticket.assignee !== "Unassigned" &&
      !employeeDepartments.has(ticket.assignee)
    ) {
      employeeDepartments.set(
        ticket.assignee,
        new Set([ticket.department]),
      );
    }
  }

  const employeeRows = [...employeeDepartments.entries()]
    .map(([name, employeeDepartmentNames]) => {
      const employeeTickets = tickets.filter(
        (ticket) => ticket.assignee === name,
      );
      const open = employeeTickets.filter(
        (ticket) => ticket.status === "open",
      ).length;
      const inProgress = employeeTickets.filter(
        (ticket) => ticket.status === "in_progress",
      ).length;
      return {
        name,
        departments: [...employeeDepartmentNames].join(", "),
        assigned: employeeTickets.length,
        open,
        inProgress,
        resolved: employeeTickets.filter((ticket) =>
          resolvedStatuses.has(ticket.status),
        ).length,
        active: open + inProgress,
      };
    })
    .sort((first, second) => first.name.localeCompare(second.name));

  const departmentNames = [
    ...new Set([
      ...departments.map((department) => department.name),
      ...tickets.map((ticket) => ticket.department),
    ]),
  ];
  const departmentRows = departmentNames.map((name) => {
    const departmentTickets = tickets.filter(
      (ticket) => ticket.department === name,
    );
    return {
      name,
      members:
        departments.find((department) => department.name === name)?.members
          .length ?? 0,
      assigned: departmentTickets.length,
      open: departmentTickets.filter((ticket) => ticket.status === "open")
        .length,
      inProgress: departmentTickets.filter(
        (ticket) => ticket.status === "in_progress",
      ).length,
      resolved: departmentTickets.filter((ticket) =>
        resolvedStatuses.has(ticket.status),
      ).length,
    };
  });

  function updateThreshold(value: string) {
    const result = saveActiveTicketThreshold(Number(value));
    setThresholdError(result.success ? "" : result.error);
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wide text-primary uppercase">
            Ticket operations
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Assignment workload
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Review ticket distribution by employee and department.
          </p>
        </div>
        <label className="flex items-center gap-3 text-sm font-medium">
          Active-ticket warning at
          <input
            type="number"
            min="1"
            max="50"
            value={threshold}
            onChange={(event) => updateThreshold(event.target.value)}
            aria-label="Active ticket warning threshold"
            className="h-9 w-20 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </label>
      </div>
      {thresholdError ? (
        <p role="alert" className="text-sm text-destructive">
          {thresholdError}
        </p>
      ) : null}

      <Surface>
        <SurfaceHeader
          title="Employee workload"
          description="Assigned tickets and current work by team member. Warning triggers above the selected active-ticket threshold."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-5 py-3 font-medium">Team member</th>
                <th className="px-3 py-3 font-medium">Department</th>
                <th className="px-3 py-3 font-medium">Assigned</th>
                <th className="px-3 py-3 font-medium">Open</th>
                <th className="px-3 py-3 font-medium">In progress</th>
                <th className="px-3 py-3 font-medium">Resolved</th>
                <th className="px-5 py-3 font-medium">Workload</th>
              </tr>
            </thead>
            <tbody>
              {employeeRows.map((employee) => (
                <tr key={employee.name} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 font-medium">{employee.name}</td>
                  <td className="px-3 py-3 text-muted-foreground">
                    {employee.departments}
                  </td>
                  <td className="px-3 py-3 tabular-nums">{employee.assigned}</td>
                  <td className="px-3 py-3 tabular-nums">{employee.open}</td>
                  <td className="px-3 py-3 tabular-nums">
                    {employee.inProgress}
                  </td>
                  <td className="px-3 py-3 tabular-nums">{employee.resolved}</td>
                  <td className="px-5 py-3">
                    {employee.active > threshold ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
                        <AlertTriangle className="size-3.5" />
                        {employee.active} active · over threshold
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        {employee.active} active
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {employeeRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-10 text-center text-sm text-muted-foreground"
                  >
                    Add team members to departments to review employee workload.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Surface>

      <Surface>
        <SurfaceHeader
          title="Department workload"
          description="Ticket counts and team size for every department with mock ticket activity."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-5 py-3 font-medium">Department</th>
                <th className="px-3 py-3 font-medium">Team members</th>
                <th className="px-3 py-3 font-medium">Assigned</th>
                <th className="px-3 py-3 font-medium">Open</th>
                <th className="px-3 py-3 font-medium">In progress</th>
                <th className="px-5 py-3 font-medium">Resolved</th>
              </tr>
            </thead>
            <tbody>
              {departmentRows.map((department) => (
                <tr key={department.name} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 font-medium">
                    <span className="inline-flex items-center gap-2">
                      <Building2 className="size-4 text-muted-foreground" />
                      {department.name}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="size-3.5 text-muted-foreground" />
                      {department.members}
                    </span>
                  </td>
                  <td className="px-3 py-3 tabular-nums">{department.assigned}</td>
                  <td className="px-3 py-3 tabular-nums">{department.open}</td>
                  <td className="px-3 py-3 tabular-nums">
                    {department.inProgress}
                  </td>
                  <td className="px-5 py-3 tabular-nums">
                    {department.resolved}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
