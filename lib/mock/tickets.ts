import type { TicketPriority, TicketStatus } from "@/lib/types/dashboard";

export const ticketCategories = [
  "Access & accounts",
  "Hardware",
  "Software",
  "Billing & finance",
  "People & HR",
  "Facilities",
  "Other",
] as const;

export const ticketDepartments = [
  "IT Support",
  "Customer Success",
  "Finance",
  "HR",
  "Facilities",
] as const;

export interface MockTicket {
  id: string;
  subject: string;
  description: string;
  category: string;
  requester: string;
  department: string;
  priority: TicketPriority;
  assignee: string;
  createdAt: string;
  status: TicketStatus;
  attachments: string[];
  updatedAt?: string;
  closedAt?: string;
  closureSummary?: string;
  comments?: TicketComment[];
  activity?: TicketActivity[];
  progress?: TicketProgress;
  firstResponseAt?: string;
  escalationLevel?: 0 | 1 | 2 | 3;
  escalationHistory?: TicketEscalation[];
}

export interface TicketComment {
  id: string;
  author: string;
  role: string;
  body: string;
  createdAt: string;
}

export interface TicketActivity {
  id: string;
  type:
    | "created"
    | "assigned"
    | "status"
    | "field"
    | "progress"
    | "comment"
    | "escalation";
  message: string;
  actor: string;
  createdAt: string;
}

export interface TicketProgress {
  percentage: number;
  blockers: string;
  expectedCompletionDate: string;
}

export interface TicketEscalation {
  level: 1 | 2 | 3;
  actor: string;
  assignedTo: string;
  reason: string;
  createdAt: string;
}

export interface NewMockTicket {
  subject: string;
  description: string;
  category: string;
  department: string;
  priority: TicketPriority;
  attachments: string[];
}

type CreateMockTicketResult =
  | { success: true; ticket: MockTicket }
  | { success: false; error: string };

export const mockTickets: MockTicket[] = [
  {
    id: "SS-10516",
    subject: "New hire unable to connect to VPN",
    description:
      "The VPN client rejects the temporary password issued during onboarding.",
    category: "Access & accounts",
    requester: "Priya Shah",
    department: "IT Support",
    priority: "high",
    assignee: "Daniel Cho",
    createdAt: "2026-12-15T09:10:00.000Z",
    status: "open",
    attachments: [],
  },
  {
    id: "SS-10515",
    subject: "Duplicate invoice on December statement",
    description:
      "A vendor invoice appears twice on the December statement and needs review.",
    category: "Billing & finance",
    requester: "Marcus Hale",
    department: "Finance",
    priority: "urgent",
    assignee: "Elena Voss",
    createdAt: "2026-12-14T15:40:00.000Z",
    status: "in_progress",
    attachments: ["december-statement.pdf"],
  },
  {
    id: "SS-10514",
    subject: "Benefits enrollment link has expired",
    description:
      "The enrollment link in the welcome email redirects to an expired page.",
    category: "People & HR",
    requester: "Hannah Ivers",
    department: "HR",
    priority: "high",
    assignee: "Sofia Nguyen",
    createdAt: "2026-12-13T11:25:00.000Z",
    status: "pending",
    attachments: [],
  },
  {
    id: "SS-10513",
    subject: "Meeting room display flickers intermittently",
    description:
      "The display in Cedar room flickers after connecting a laptop over HDMI.",
    category: "Facilities",
    requester: "Jordan Ellis",
    department: "Facilities",
    priority: "medium",
    assignee: "Owen Blake",
    createdAt: "2026-12-12T08:35:00.000Z",
    status: "resolved",
    attachments: [],
  },
  {
    id: "SS-10512",
    subject: "Customer export times out for large workspaces",
    description:
      "Exporting more than 5,000 records times out before a download is created.",
    category: "Software",
    requester: "Maya Chen",
    department: "Customer Success",
    priority: "medium",
    assignee: "Liam Ortiz",
    createdAt: "2026-12-11T13:05:00.000Z",
    status: "open",
    attachments: ["export-error.png"],
  },
  {
    id: "SS-10511",
    subject: "Payroll calendar access restored",
    description:
      "The December payroll calendar is now visible to the HR operations group.",
    category: "Access & accounts",
    requester: "Chris Adeyemi",
    department: "HR",
    priority: "low",
    assignee: "Sofia Nguyen",
    createdAt: "2026-12-10T10:15:00.000Z",
    status: "closed",
    attachments: [],
  },
];

const storageKey = "smartsupport.mock-tickets";
const ticketsChangedEvent = "smartsupport:mock-tickets-change";
const validStatuses = new Set<TicketStatus>([
  "open",
  "in_progress",
  "pending",
  "resolved",
  "closed",
]);
const validPriorities = new Set<TicketPriority>([
  "low",
  "medium",
  "high",
  "urgent",
]);

export function createMockTicket(
  input: NewMockTicket,
  requester: string,
): CreateMockTicketResult {
  const tickets = getMockTickets();
  const latestId = tickets.reduce(
    (max, ticket) => Math.max(max, getTicketSequence(ticket.id)),
    0,
  );
  const ticket: MockTicket = {
    ...input,
    id: `SS-${String(latestId + 1).padStart(5, "0")}`,
    requester,
    assignee: "Unassigned",
    createdAt: new Date().toISOString(),
    status: "open",
    comments: [],
    activity: [
      {
        id: createId(),
        type: "created",
        message: "Ticket created",
        actor: requester,
        createdAt: new Date().toISOString(),
      },
    ],
    progress: {
      percentage: 0,
      blockers: "",
      expectedCompletionDate: "",
    },
  };

  if (typeof window === "undefined") {
    return {
      success: false,
      error: "Mock tickets can only be created in a browser.",
    };
  }

  const saved = saveTickets([...tickets, ticket]);
  if (!saved) {
    return {
      success: false,
      error: "Unable to save this mock ticket in your browser.",
    };
  }

  return { success: true, ticket };
}

export function subscribeToMockTickets(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(ticketsChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(ticketsChangedEvent, onChange);
  };
}

export function getMockTicketsSnapshot() {
  if (typeof window === "undefined") return "[]";
  return window.localStorage.getItem(storageKey) ?? "[]";
}

export function parseMockTicketsSnapshot(snapshot: string): MockTicket[] {
  const savedTickets = parseSavedTickets(snapshot);
  const mergedTickets = new Map(
    mockTickets.map((ticket) => [ticket.id, normalizeTicket(ticket)]),
  );
  for (const ticket of savedTickets) {
    mergedTickets.set(ticket.id, normalizeTicket(ticket));
  }

  return [...mergedTickets.values()].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  );
}

export function getMockTicket(ticketId: string) {
  return getMockTickets().find((ticket) => ticket.id === ticketId) ?? null;
}

export function updateMockTicket(
  ticketId: string,
  actor: string,
  update:
    | { type: "status"; status: TicketStatus; closureSummary?: string }
    | { type: "assignment"; department: string; assignee: string }
    | { type: "priority"; priority: TicketPriority }
    | { type: "category"; category: string }
    | {
        type: "escalation";
        level: 1 | 2 | 3;
        assignedTo: string;
        reason: string;
      }
    | {
        type: "progress";
        progress: TicketProgress;
      },
) {
  const ticket = getMockTicket(ticketId);
  if (!ticket) {
    return { success: false as const, error: "Ticket could not be found." };
  }
  if (
    update.type === "assignment" &&
    update.department === ticket.department &&
    update.assignee === ticket.assignee
  ) {
    return { success: true as const, ticket };
  }
  if (
    update.type === "status" &&
    update.status === "closed" &&
    !update.closureSummary?.trim()
  ) {
    return {
      success: false as const,
      error: "Add a closure summary before closing this ticket.",
    };
  }
  if (
    update.type === "priority" &&
    update.priority === ticket.priority
  ) {
    return { success: true as const, ticket };
  }
  if (update.type === "category" && update.category === ticket.category) {
    return { success: true as const, ticket };
  }
  if (
    update.type === "assignment" &&
    (!update.department.trim() || !update.assignee.trim())
  ) {
    return {
      success: false as const,
      error: "Choose a department and technician for this assignment.",
    };
  }
  if (
    update.type === "escalation" &&
    (update.level !== (ticket.escalationLevel ?? 0) + 1 ||
      ticket.escalationHistory?.some(
        (escalation) => escalation.level === update.level,
      ))
  ) {
    return {
      success: false as const,
      error: "This escalation level has already been used or is out of sequence.",
    };
  }
  if (
    update.type === "escalation" &&
    (!update.assignedTo.trim() || !update.reason.trim())
  ) {
    return {
      success: false as const,
      error: "Choose an escalation assignee and provide a reason.",
    };
  }

  const updated = normalizeTicket(ticket);
  const createdAt = new Date().toISOString();
  const activity: TicketActivity =
    update.type === "status"
      ? {
          id: createId(),
          type: "status",
          message:
            update.status === "closed"
              ? `Status changed from ${statusLabel(ticket.status)} to Closed · Closure summary: ${update.closureSummary!.trim()}`
              : `Status changed from ${statusLabel(ticket.status)} to ${statusLabel(update.status)}`,
          actor,
          createdAt,
        }
      : update.type === "assignment"
        ? {
            id: createId(),
            type: "assigned",
            message: assignmentActivityMessage(ticket, update),
            actor,
            createdAt,
          }
        : update.type === "escalation"
          ? {
              id: createId(),
              type: "escalation",
              message: `Escalated to ${escalationLevelLabel(update.level)} · assigned to ${update.assignedTo.trim()} · ${update.reason.trim()}`,
              actor,
              createdAt,
            }
          : update.type === "priority"
            ? {
                id: createId(),
                type: "field",
                message: `Priority changed from ${ticket.priority} to ${update.priority}`,
                actor,
                createdAt,
              }
            : update.type === "category"
              ? {
                  id: createId(),
                  type: "field",
                  message: `Category changed from ${ticket.category} to ${update.category}`,
                  actor,
                  createdAt,
                }
              : {
              id: createId(),
              type: "progress",
              message: `Progress updated to ${update.progress.percentage}%`,
              actor,
              createdAt,
                };

  if (update.type === "status") {
    updated.status = update.status;
    if (update.status === "closed") {
      updated.closedAt = createdAt;
      updated.closureSummary = update.closureSummary!.trim();
    } else if (ticket.status === "closed") {
      updated.closedAt = undefined;
      updated.closureSummary = undefined;
    }
    if (update.status === "resolved" || update.status === "closed") {
      updated.progress = {
        ...updated.progress!,
        percentage: 100,
      };
    } else if (
      (update.status === "open" || update.status === "pending") &&
      updated.progress!.percentage === 100
    ) {
      updated.progress = { ...updated.progress!, percentage: 0 };
    }
  } else if (update.type === "assignment") {
    updated.department = update.department;
    updated.assignee = update.assignee;
  } else if (update.type === "priority") {
    updated.priority = update.priority;
  } else if (update.type === "category") {
    updated.category = update.category.trim();
  } else if (update.type === "escalation") {
    updated.escalationLevel = update.level;
    updated.escalationHistory = [
      ...updated.escalationHistory!,
      {
        level: update.level,
        actor,
        assignedTo: update.assignedTo.trim(),
        reason: update.reason.trim(),
        createdAt,
      },
    ];
  } else {
    updated.progress = update.progress;
  }
  updated.updatedAt = createdAt;
  updated.activity = [...updated.activity!, activity];

  return saveTicketUpdate(updated);
}

export function addMockTicketComment(
  ticketId: string,
  actor: string,
  role: string,
  body: string,
) {
  const ticket = getMockTicket(ticketId);
  if (!ticket) {
    return { success: false as const, error: "Ticket could not be found." };
  }
  const createdAt = new Date().toISOString();
  const updated = normalizeTicket(ticket);
  updated.comments = [
    ...updated.comments!,
    { id: createId(), author: actor, role, body: body.trim(), createdAt },
  ];
  if (role !== "User" && !updated.firstResponseAt) {
    updated.firstResponseAt = createdAt;
  }
  updated.activity = [
    ...updated.activity!,
    {
      id: createId(),
      type: "comment",
      message: "Added a reply",
      actor,
      createdAt,
    },
  ];
  updated.updatedAt = createdAt;
  return saveTicketUpdate(updated);
}

function saveTicketUpdate(ticket: MockTicket) {
  const tickets = getMockTickets().map((current) =>
    current.id === ticket.id ? ticket : current,
  );
  if (!saveTickets(tickets)) {
    return {
      success: false as const,
      error: "Unable to save this ticket update in your browser.",
    };
  }
  return { success: true as const, ticket };
}

function saveTickets(tickets: MockTicket[]) {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(tickets));
    window.dispatchEvent(new Event(ticketsChangedEvent));
    return true;
  } catch {
    return false;
  }
}

function getMockTickets() {
  if (typeof window === "undefined") return mockTickets.map(normalizeTicket);
  return parseMockTicketsSnapshot(
    window.localStorage.getItem(storageKey) ?? "[]",
  );
}

function parseSavedTickets(snapshot: string) {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (Array.isArray(parsed)) {
      return parsed.filter(isMockTicket).map(normalizeTicket);
    }
  } catch {
    return [];
  }
  return [];
}

function normalizeTicket(ticket: MockTicket): MockTicket {
  const createdAt = ticket.createdAt;
  const progress =
    ticket.progress &&
    Number.isFinite(ticket.progress.percentage) &&
    ticket.progress.percentage >= 0 &&
    ticket.progress.percentage <= 100
      ? ticket.progress
      : {
          percentage:
            ticket.status === "resolved" || ticket.status === "closed"
              ? 100
              : ticket.status === "in_progress"
                ? 40
                : 0,
          blockers: "",
          expectedCompletionDate: "",
        };
  const activity =
    ticket.activity && ticket.activity.every(isTicketActivity)
      ? ticket.activity
      : [
          {
            id: `created-${ticket.id}`,
            type: "created" as const,
            message: "Ticket created",
            actor: ticket.requester,
            createdAt,
          },
          ...(ticket.assignee === "Unassigned"
            ? []
            : [
                {
                  id: `assigned-${ticket.id}`,
                  type: "assigned" as const,
                  message: `Assigned to ${ticket.assignee}`,
                  actor: "Support team",
                  createdAt,
                },
              ]),
          ...(ticket.status === "open"
            ? []
            : [
                {
                  id: `status-${ticket.id}`,
                  type: "status" as const,
                  message: `Status set to ${statusLabel(ticket.status)}`,
                  actor: ticket.assignee,
                  createdAt,
                },
              ]),
        ];

  return {
    ...ticket,
    updatedAt:
      ticket.updatedAt && Number.isFinite(Date.parse(ticket.updatedAt))
        ? ticket.updatedAt
        : [...activity]
            .sort(
              (first, second) =>
                Date.parse(second.createdAt) - Date.parse(first.createdAt),
            )[0]?.createdAt ?? createdAt,
    closedAt:
      ticket.closedAt && Number.isFinite(Date.parse(ticket.closedAt))
        ? ticket.closedAt
        : ticket.status === "closed"
          ? activity
              .filter(
                (item) =>
                  item.type === "status" &&
                  /(?:to|set to) Closed$/i.test(item.message),
              )
              .sort(
                (first, second) =>
                  Date.parse(second.createdAt) - Date.parse(first.createdAt),
              )[0]?.createdAt
          : undefined,
    closureSummary:
      typeof ticket.closureSummary === "string"
        ? ticket.closureSummary
        : undefined,
    comments:
      ticket.comments?.filter(isTicketComment) ??
      (ticket.id === "SS-10515"
        ? [
            {
              id: "comment-10515-1",
              author: "Elena Voss",
              role: "Support Team",
              body: "I am comparing the statement with the vendor ledger and will share an update shortly.",
              createdAt: "2026-12-14T16:05:00.000Z",
            },
          ]
        : []),
    activity,
    progress,
    firstResponseAt:
      typeof ticket.firstResponseAt === "string" &&
      Number.isFinite(Date.parse(ticket.firstResponseAt))
        ? ticket.firstResponseAt
        : undefined,
    escalationLevel:
      ticket.escalationLevel !== undefined &&
      [0, 1, 2, 3].includes(ticket.escalationLevel)
        ? ticket.escalationLevel
        : 0,
    escalationHistory:
      ticket.escalationHistory
        ?.filter(isStoredTicketEscalation)
        .map((item) => ({
          level: item.level,
          actor: item.actor,
          assignedTo: item.assignedTo ?? "Unassigned",
          reason: item.reason ?? "No reason recorded",
          createdAt: item.createdAt,
        })) ?? [],
  };
}

function isTicketComment(value: unknown): value is TicketComment {
  if (typeof value !== "object" || value === null) return false;
  const comment = value as Record<string, unknown>;
  return (
    typeof comment.id === "string" &&
    typeof comment.author === "string" &&
    typeof comment.role === "string" &&
    typeof comment.body === "string" &&
    typeof comment.createdAt === "string"
  );
}

function isTicketActivity(value: unknown): value is TicketActivity {
  if (typeof value !== "object" || value === null) return false;
  const activity = value as Record<string, unknown>;
  return (
    typeof activity.id === "string" &&
    [
      "created",
      "assigned",
      "status",
      "field",
      "progress",
      "comment",
      "escalation",
    ].includes(
      activity.type as string,
    ) &&
    typeof activity.message === "string" &&
    typeof activity.actor === "string" &&
    typeof activity.createdAt === "string"
  );
}

function isStoredTicketEscalation(
  value: unknown,
): value is Omit<TicketEscalation, "assignedTo" | "reason"> &
  Partial<Pick<TicketEscalation, "assignedTo" | "reason">> {
  if (typeof value !== "object" || value === null) return false;
  const escalation = value as Record<string, unknown>;
  return (
    [1, 2, 3].includes(escalation.level as number) &&
    typeof escalation.actor === "string" &&
    (escalation.assignedTo === undefined ||
      typeof escalation.assignedTo === "string") &&
    (escalation.reason === undefined ||
      typeof escalation.reason === "string") &&
    typeof escalation.createdAt === "string"
  );
}

function statusLabel(status: TicketStatus) {
  return status === "in_progress"
    ? "In Progress"
    : status === "pending"
      ? "On Hold"
      : status.charAt(0).toUpperCase() + status.slice(1);
}

export function escalationLevelLabel(level: 0 | 1 | 2 | 3) {
  return [
    "No escalation",
    "Level 1 · Team lead",
    "Level 2 · Department head",
    "Level 3 · Executive",
  ][level];
}

function assignmentActivityMessage(
  ticket: MockTicket,
  assignment: { department: string; assignee: string },
) {
  if (ticket.department !== assignment.department) {
    return `Reassigned from ${ticket.department} / ${ticket.assignee} to ${assignment.department} / ${assignment.assignee}`;
  }
  if (ticket.assignee === "Unassigned") {
    return `Assigned to ${assignment.assignee} in ${assignment.department}`;
  }
  return `Reassigned from ${ticket.assignee} to ${assignment.assignee} in ${assignment.department}`;
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getTicketSequence(id: string) {
  const sequence = Number(id.match(/\d+$/)?.[0]);
  return Number.isFinite(sequence) ? sequence : 0;
}

function isMockTicket(value: unknown): value is MockTicket {
  if (typeof value !== "object" || value === null) return false;
  const ticket = value as Record<string, unknown>;

  const validCoreFields =
    typeof ticket.id === "string" &&
    typeof ticket.subject === "string" &&
    typeof ticket.description === "string" &&
    typeof ticket.category === "string" &&
    typeof ticket.requester === "string" &&
    typeof ticket.department === "string" &&
    typeof ticket.priority === "string" &&
    validPriorities.has(ticket.priority as TicketPriority) &&
    typeof ticket.assignee === "string" &&
    typeof ticket.createdAt === "string" &&
    typeof ticket.status === "string" &&
    validStatuses.has(ticket.status as TicketStatus) &&
    Array.isArray(ticket.attachments) &&
    ticket.attachments.every((file) => typeof file === "string");
  if (!validCoreFields) return false;
  if (
    ticket.comments !== undefined &&
    (!Array.isArray(ticket.comments) ||
      !ticket.comments.every(isTicketComment))
  ) {
    return false;
  }
  if (
    ticket.activity !== undefined &&
    (!Array.isArray(ticket.activity) ||
      !ticket.activity.every(isTicketActivity))
  ) {
    return false;
  }
  if (
    ticket.firstResponseAt !== undefined &&
    (typeof ticket.firstResponseAt !== "string" ||
      !Number.isFinite(Date.parse(ticket.firstResponseAt)))
  ) {
    return false;
  }
  if (
    ticket.updatedAt !== undefined &&
    (typeof ticket.updatedAt !== "string" ||
      !Number.isFinite(Date.parse(ticket.updatedAt)))
  ) {
    return false;
  }
  if (
    ticket.closedAt !== undefined &&
    (typeof ticket.closedAt !== "string" ||
      !Number.isFinite(Date.parse(ticket.closedAt)))
  ) {
    return false;
  }
  if (
    ticket.closureSummary !== undefined &&
    typeof ticket.closureSummary !== "string"
  ) {
    return false;
  }
  if (
    ticket.escalationLevel !== undefined &&
    ![0, 1, 2, 3].includes(ticket.escalationLevel as number)
  ) {
    return false;
  }
  if (
    ticket.escalationHistory !== undefined &&
    (!Array.isArray(ticket.escalationHistory) ||
      !ticket.escalationHistory.every(isStoredTicketEscalation))
  ) {
    return false;
  }
  if (ticket.progress !== undefined) {
    if (typeof ticket.progress !== "object" || ticket.progress === null) {
      return false;
    }
    const progress = ticket.progress as Record<string, unknown>;
    if (
      typeof progress.percentage !== "number" ||
      !Number.isInteger(progress.percentage) ||
      progress.percentage < 0 ||
      progress.percentage > 100 ||
      typeof progress.blockers !== "string" ||
      typeof progress.expectedCompletionDate !== "string"
    ) {
      return false;
    }
  }
  return true;
}
