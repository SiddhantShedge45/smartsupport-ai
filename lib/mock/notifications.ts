import { getTicketSla, type MockSlaPolicies } from "@/lib/mock/sla";
import type { MockTicket, TicketActivity } from "@/lib/mock/tickets";
import type { MockDepartment } from "@/lib/mock/departments";
import type { MockUser } from "@/lib/mock/auth";

export type NotificationCategory =
  | "ticket_assignment"
  | "ticket_reassignment"
  | "ticket_status"
  | "sla_approaching"
  | "sla_breach"
  | "ticket_escalation"
  | "ticket_resolution"
  | "ticket_reopening";

export interface MockNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  createdAt: string;
  ticketId: string;
  read: boolean;
}

export interface MockAnnouncement {
  id: string;
  title: string;
  message: string;
  department: string;
  author: string;
  publishedAt: string;
  expiresAt: string;
}

const readStorageKey = "smartsupport.mock-read-notifications";
const readChangedEvent = "smartsupport:mock-read-notifications-change";
const announcementsStorageKey = "smartsupport.mock-announcements";
const announcementsChangedEvent = "smartsupport:mock-announcements-change";

const starterAnnouncements: MockAnnouncement[] = [
  {
    id: "announcement-it-maintenance",
    title: "VPN maintenance window",
    message:
      "The VPN gateway will receive a scheduled update outside business hours. Save active work before the maintenance window.",
    department: "IT Support",
    author: "Daniel Cho",
    publishedAt: "2026-12-29T09:00:00.000Z",
    expiresAt: "2027-01-05T23:59:59.000Z",
  },
  {
    id: "announcement-hr-benefits",
    title: "Benefits enrollment reminder",
    message: "The open enrollment window has ended. Contact HR for follow-up questions.",
    department: "HR",
    author: "Sofia Nguyen",
    publishedAt: "2026-12-15T09:00:00.000Z",
    expiresAt: "2026-12-22T23:59:59.000Z",
  },
];

export function getTicketNotifications(
  tickets: MockTicket[],
  policies: MockSlaPolicies,
  readIds: string[],
  now: number,
  user: MockUser,
) {
  const visibleTickets =
    user.role === "user"
      ? tickets.filter(
          (ticket) =>
            ticket.requester.toLowerCase() === user.name.toLowerCase() ||
            ticket.requester.toLowerCase() === user.email.toLowerCase(),
        )
      : tickets;
  const notifications = visibleTickets.flatMap((ticket) => {
    const activityNotifications = (ticket.activity ?? [])
      .map((activity) => createActivityNotification(ticket, activity))
      .filter((item): item is Omit<MockNotification, "read"> => item !== null);
    if (now <= 0 || !isActive(ticket)) return activityNotifications;

    const sla = getTicketSla(ticket, now, policies);
    const slaNotifications: Omit<MockNotification, "read">[] = [];
    for (const metric of [
      {
        type: "response",
        status: sla.responseStatus,
        deadline: sla.responseDeadline,
        target: sla.responseTargetMs,
      },
      {
        type: "resolution",
        status: sla.resolutionStatus,
        deadline: sla.resolutionDeadline,
        target: sla.resolutionTargetMs,
      },
    ]) {
      if (metric.status !== "approaching" && metric.status !== "breached") {
        continue;
      }
      const breached = metric.status === "breached";
      const category = breached ? "sla_breach" : "sla_approaching";
      const id = `sla:${ticket.id}:${metric.type}:${metric.status}`;
      slaNotifications.push({
        id,
        title: breached ? "SLA breach" : "SLA approaching deadline",
        message: `${ticket.id} · ${ticket.subject} — ${metric.type} deadline ${breached ? "has passed" : "is approaching"}.`,
        category,
        createdAt: new Date(
          breached
            ? metric.deadline
            : metric.deadline - Math.max(60 * 60 * 1000, metric.target * 0.2),
        ).toISOString(),
        ticketId: ticket.id,
      });
    }
    return [...activityNotifications, ...slaNotifications];
  });

  return notifications
    .map((notification) => ({
      ...notification,
      read: readIds.includes(notification.id),
    }))
    .sort(
      (first, second) =>
        Date.parse(second.createdAt) - Date.parse(first.createdAt),
    );
}

export function getReadNotificationIdsSnapshot() {
  if (typeof window === "undefined") return "[]";
  return window.localStorage.getItem(readStorageKey) ?? "[]";
}

export function parseReadNotificationIdsSnapshot(snapshot: string) {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function subscribeToReadNotifications(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(readChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(readChangedEvent, onChange);
  };
}

export function markMockNotificationsRead(ids: string[]) {
  if (typeof window === "undefined") {
    return {
      success: false as const,
      error: "Notifications can only be updated in a browser.",
    };
  }
  try {
    const readIds = parseReadNotificationIdsSnapshot(
      window.localStorage.getItem(readStorageKey) ?? "[]",
    );
    const nextIds = new Set([...readIds, ...ids]);
    window.localStorage.setItem(readStorageKey, JSON.stringify([...nextIds]));
    window.dispatchEvent(new Event(readChangedEvent));
    return { success: true as const };
  } catch {
    return {
      success: false as const,
      error: "Unable to update notification read status in your browser.",
    };
  }
}

export function getMockAnnouncementsSnapshot() {
  if (typeof window === "undefined") return "[]";
  return window.localStorage.getItem(announcementsStorageKey) ?? "[]";
}

export function parseMockAnnouncementsSnapshot(snapshot: string) {
  const announcements = new Map(
    starterAnnouncements.map((announcement) => [
      announcement.id,
      announcement,
    ]),
  );
  for (const announcement of parseSavedAnnouncements(snapshot)) {
    announcements.set(announcement.id, announcement);
  }
  return [...announcements.values()].sort(
    (first, second) =>
      Date.parse(second.publishedAt) - Date.parse(first.publishedAt),
  );
}

export function subscribeToMockAnnouncements(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(announcementsChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(announcementsChangedEvent, onChange);
  };
}

export function createMockAnnouncement(
  input: Omit<MockAnnouncement, "id" | "author" | "publishedAt">,
  author: string,
) {
  const announcement: MockAnnouncement = {
    ...input,
    id: `announcement-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    author,
    publishedAt: new Date().toISOString(),
  };
  if (
    !announcement.title.trim() ||
    !announcement.message.trim() ||
    !announcement.department.trim() ||
    !Number.isFinite(Date.parse(announcement.expiresAt))
  ) {
    return {
      success: false as const,
      error: "Enter a title, message, department, and valid expiration date.",
    };
  }
  if (typeof window === "undefined") {
    return {
      success: false as const,
      error: "Announcements can only be created in a browser.",
    };
  }
  try {
    const announcements = parseMockAnnouncementsSnapshot(
      window.localStorage.getItem(announcementsStorageKey) ?? "[]",
    );
    window.localStorage.setItem(
      announcementsStorageKey,
      JSON.stringify([...announcements, announcement]),
    );
    window.dispatchEvent(new Event(announcementsChangedEvent));
    return { success: true as const, announcement };
  } catch {
    return {
      success: false as const,
      error: "Unable to save this announcement in your browser.",
    };
  }
}

export function getVisibleAnnouncements(
  announcements: MockAnnouncement[],
  departments: MockDepartment[],
  user: MockUser,
) {
  if (user.role === "admin" || user.role === "department-head") {
    return announcements;
  }
  const userDepartments = new Set(
    departments
      .filter(
        (department) =>
          department.head.toLowerCase() === user.name.toLowerCase() ||
          department.members.some(
            (member) => member.name.toLowerCase() === user.name.toLowerCase(),
          ),
      )
      .map((department) => department.name),
  );
  return announcements.filter((announcement) =>
    userDepartments.has(announcement.department),
  );
}

export function getActivityCategory(activity: TicketActivity) {
  if (activity.type === "assigned") {
    return activity.message.toLowerCase().includes("reassign")
      ? "ticket_reassignment"
      : "ticket_assignment";
  }
  if (activity.type === "escalation") return "ticket_escalation";
  if (activity.type !== "status") return null;
  if (/\bto (?:Resolved|Closed)\b/i.test(activity.message)) {
    return "ticket_resolution";
  }
  if (/\bfrom (?:Resolved|Closed) to (?:Open|In Progress|On Hold)\b/i.test(activity.message)) {
    return "ticket_reopening";
  }
  return "ticket_status";
}

function createActivityNotification(
  ticket: MockTicket,
  activity: TicketActivity,
): Omit<MockNotification, "read"> | null {
  const category = getActivityCategory(activity);
  if (!category) return null;
  const titles: Record<NotificationCategory, string> = {
    ticket_assignment: "Ticket assignment",
    ticket_reassignment: "Ticket reassignment",
    ticket_status: "Ticket status update",
    sla_approaching: "SLA approaching deadline",
    sla_breach: "SLA breach",
    ticket_escalation: "Ticket escalation",
    ticket_resolution: "Ticket resolved",
    ticket_reopening: "Ticket reopened",
  };
  return {
    id: `activity:${ticket.id}:${activity.id}`,
    title: titles[category],
    message: `${ticket.id} · ${ticket.subject} — ${activity.message}`,
    category,
    createdAt: activity.createdAt,
    ticketId: ticket.id,
  };
}

function isActive(ticket: MockTicket) {
  return !["resolved", "closed"].includes(ticket.status);
}

function parseSavedAnnouncements(snapshot: string) {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    return Array.isArray(parsed)
      ? parsed.filter(isMockAnnouncement)
      : [];
  } catch {
    return [];
  }
}

function isMockAnnouncement(value: unknown): value is MockAnnouncement {
  if (typeof value !== "object" || value === null) return false;
  const announcement = value as Record<string, unknown>;
  return (
    typeof announcement.id === "string" &&
    typeof announcement.title === "string" &&
    typeof announcement.message === "string" &&
    typeof announcement.department === "string" &&
    typeof announcement.author === "string" &&
    typeof announcement.publishedAt === "string" &&
    typeof announcement.expiresAt === "string" &&
    Number.isFinite(Date.parse(announcement.publishedAt)) &&
    Number.isFinite(Date.parse(announcement.expiresAt))
  );
}
