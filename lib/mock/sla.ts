import type { MockTicket } from "@/lib/mock/tickets";
import type { TicketPriority } from "@/lib/types/dashboard";

export type TicketSlaStatus = "on_track" | "approaching" | "breached" | "met";

export interface MockSlaPolicy {
  responseHours: number;
  resolutionHours: number;
}

export type MockSlaPolicies = Record<TicketPriority, MockSlaPolicy>;
const ticketPriorities: TicketPriority[] = ["urgent", "high", "medium", "low"];

export const defaultSlaPolicies: MockSlaPolicies = {
  urgent: { responseHours: 1, resolutionHours: 4 },
  high: { responseHours: 2, resolutionHours: 8 },
  medium: { responseHours: 4, resolutionHours: 24 },
  low: { responseHours: 8, resolutionHours: 72 },
};

export const slaPriorityLabels: Record<TicketPriority, string> = {
  urgent: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

const storageKey = "smartsupport.mock-sla-policies";
const policiesChangedEvent = "smartsupport:mock-sla-policies-change";

export function getSlaPoliciesSnapshot() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(storageKey) ?? "";
}

export function parseSlaPoliciesSnapshot(snapshot: string): MockSlaPolicies {
  if (!snapshot) return defaultSlaPolicies;
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (typeof parsed !== "object" || parsed === null) {
      return defaultSlaPolicies;
    }
    const policies = parsed as Record<string, unknown>;
    const result = { ...defaultSlaPolicies };
    for (const priority of ticketPriorities) {
      const value = policies[priority];
      if (isSlaPolicy(value)) result[priority] = value;
    }
    return result;
  } catch {
    return defaultSlaPolicies;
  }
}

export function subscribeToSlaPolicies(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(policiesChangedEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(policiesChangedEvent, onChange);
  };
}

export function saveSlaPolicies(policies: MockSlaPolicies) {
  for (const priority of ticketPriorities) {
    const policy = policies[priority];
    if (!isSlaPolicy(policy) || policy.responseHours > policy.resolutionHours) {
      return {
        success: false as const,
        error: `${slaPriorityLabels[priority]} SLA values must be whole hours from 1 to 720, with response time no greater than resolution time.`,
      };
    }
  }
  if (typeof window === "undefined") {
    return {
      success: false as const,
      error: "SLA policies can only be saved in a browser.",
    };
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(policies));
    window.dispatchEvent(new Event(policiesChangedEvent));
    return { success: true as const };
  } catch {
    return {
      success: false as const,
      error: "Unable to save SLA policies in your browser.",
    };
  }
}

export function getTicketSla(
  ticket: MockTicket,
  now: number,
  policies: MockSlaPolicies = defaultSlaPolicies,
) {
  const createdAt = Date.parse(ticket.createdAt);
  const policy = policies[ticket.priority];
  const resolutionTargetMs = policy.resolutionHours * 60 * 60 * 1000;
  const responseTargetMs = policy.responseHours * 60 * 60 * 1000;
  const resolutionDeadline = createdAt + resolutionTargetMs;
  const responseDeadline = createdAt + responseTargetMs;
  const isComplete = ticket.status === "resolved" || ticket.status === "closed";
  const completedAt = isComplete ? getCompletedAt(ticket, createdAt) : null;
  const referenceTime = completedAt ?? now;
  const firstResponseAt = ticket.firstResponseAt
    ? Date.parse(ticket.firstResponseAt)
    : completedAt;
  const remainingResolutionMs = resolutionDeadline - referenceTime;
  const remainingResponseMs = responseDeadline - (firstResponseAt ?? now);
  const resolutionStatus = getMetricStatus(
    remainingResolutionMs,
    resolutionTargetMs,
    isComplete,
  );
  const validResponseTime =
    firstResponseAt !== null && Number.isFinite(firstResponseAt);
  const responseStatus = getMetricStatus(
    remainingResponseMs,
    responseTargetMs,
    validResponseTime,
  );
  const status: TicketSlaStatus =
    resolutionStatus === "breached" || responseStatus === "breached"
      ? "breached"
      : resolutionStatus === "approaching" || responseStatus === "approaching"
        ? "approaching"
        : isComplete
          ? "met"
          : "on_track";

  return {
    ageMs: Math.max(0, referenceTime - createdAt),
    resolutionDeadline,
    responseDeadline,
    remainingResolutionMs,
    remainingResponseMs,
    resolutionStatus,
    responseStatus,
    status,
    resolutionTargetMs,
    responseTargetMs,
    isComplete,
  };
}

function getCompletedAt(ticket: MockTicket, fallback: number) {
  const completionActivity = ticket.activity
    ?.filter(
      (item) =>
        item.type === "status" &&
        /(?:to|set to) (?:Resolved|Closed)$/i.test(item.message),
    )
    .sort(
      (first, second) =>
        Date.parse(second.createdAt) - Date.parse(first.createdAt),
    )[0];
  return completionActivity
    ? Date.parse(completionActivity.createdAt)
    : fallback;
}

function getMetricStatus(
  remainingMs: number,
  targetMs: number,
  isComplete: boolean,
): TicketSlaStatus {
  if (isComplete) return remainingMs < 0 ? "breached" : "met";
  if (remainingMs <= 0) return "breached";
  return remainingMs <= Math.max(60 * 60 * 1000, targetMs * 0.2)
    ? "approaching"
    : "on_track";
}

function isSlaPolicy(value: unknown): value is MockSlaPolicy {
  if (typeof value !== "object" || value === null) return false;
  const policy = value as Record<string, unknown>;
  return (
    typeof policy.responseHours === "number" &&
    Number.isInteger(policy.responseHours) &&
    policy.responseHours >= 1 &&
    policy.responseHours <= 720 &&
    typeof policy.resolutionHours === "number" &&
    Number.isInteger(policy.resolutionHours) &&
    policy.resolutionHours >= 1 &&
    policy.resolutionHours <= 720 &&
    policy.responseHours <= policy.resolutionHours
  );
}
