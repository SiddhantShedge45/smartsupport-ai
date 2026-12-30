"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import {
  Bell,
  Building2,
  Check,
  CheckCheck,
  ExternalLink,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Surface, SurfaceHeader } from "@/components/ui/surface";
import { useCurrentTime } from "@/components/sla/use-current-time";
import {
  getMockDepartmentsSnapshot,
  parseMockDepartmentsSnapshot,
  subscribeToMockDepartments,
} from "@/lib/mock/departments";
import {
  createMockAnnouncement,
  getMockAnnouncementsSnapshot,
  getReadNotificationIdsSnapshot,
  getTicketNotifications,
  getVisibleAnnouncements,
  markMockNotificationsRead,
  parseMockAnnouncementsSnapshot,
  parseReadNotificationIdsSnapshot,
  subscribeToMockAnnouncements,
  subscribeToReadNotifications,
  type MockAnnouncement,
  type MockNotification,
} from "@/lib/mock/notifications";
import {
  getSlaPoliciesSnapshot,
  parseSlaPoliciesSnapshot,
  subscribeToSlaPolicies,
} from "@/lib/mock/sla";
import {
  getMockTicketsSnapshot,
  parseMockTicketsSnapshot,
  subscribeToMockTickets,
} from "@/lib/mock/tickets";
import type { MockUser } from "@/lib/mock/auth";

type ReadFilter = "all" | "unread" | "read";

const categoryLabels: Record<MockNotification["category"], string> = {
  ticket_assignment: "Assignment",
  ticket_reassignment: "Reassignment",
  ticket_status: "Status update",
  sla_approaching: "SLA approaching",
  sla_breach: "SLA breach",
  ticket_escalation: "Escalation",
  ticket_resolution: "Resolution",
  ticket_reopening: "Reopened",
};

function useNotificationData(user: MockUser) {
  const now = useCurrentTime();
  const ticketsSnapshot = useSyncExternalStore(
    subscribeToMockTickets,
    getMockTicketsSnapshot,
    () => "[]",
  );
  const tickets = parseMockTicketsSnapshot(ticketsSnapshot);
  const policiesSnapshot = useSyncExternalStore(
    subscribeToSlaPolicies,
    getSlaPoliciesSnapshot,
    () => "",
  );
  const policies = parseSlaPoliciesSnapshot(policiesSnapshot);
  const readSnapshot = useSyncExternalStore(
    subscribeToReadNotifications,
    getReadNotificationIdsSnapshot,
    () => "[]",
  );
  const readIds = parseReadNotificationIdsSnapshot(readSnapshot);
  const departmentsSnapshot = useSyncExternalStore(
    subscribeToMockDepartments,
    getMockDepartmentsSnapshot,
    () => "[]",
  );
  const departments = parseMockDepartmentsSnapshot(departmentsSnapshot);
  const announcementsSnapshot = useSyncExternalStore(
    subscribeToMockAnnouncements,
    getMockAnnouncementsSnapshot,
    () => "[]",
  );
  const announcements = getVisibleAnnouncements(
    parseMockAnnouncementsSnapshot(announcementsSnapshot),
    departments,
    user,
  );
  const notifications = getTicketNotifications(
    tickets,
    policies,
    readIds,
    now,
    user,
  );
  return {
    notifications,
    announcements,
    departments,
    now,
    unreadCount: notifications.filter((notification) => !notification.read)
      .length,
  };
}

export function NotificationBell({ user }: { user: MockUser }) {
  const data = useNotificationData(user);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<ReadFilter>("all");
  const [error, setError] = useState("");

  function markRead(ids: string[]) {
    const result = markMockNotificationsRead(ids);
    setError(result.success ? "" : result.error);
  }

  const filteredNotifications = filterNotifications(data.notifications, filter);

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="icon"
        aria-label={`Notifications, ${data.unreadCount} unread`}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative"
      >
        <Bell />
        {data.unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">
            {data.unreadCount > 99 ? "99+" : data.unreadCount}
          </span>
        ) : null}
      </Button>
      {open ? (
        <section
          role="dialog"
          aria-label="Notification center"
          className="absolute top-full right-0 z-50 mt-2 w-[min(92vw,26rem)] rounded-xl border border-border bg-popover text-popover-foreground shadow-lg"
        >
          <div className="flex items-start justify-between gap-3 border-b border-border p-4">
            <div>
              <h2 className="text-sm font-semibold">Notifications</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.unreadCount} unread · Recent ticket activity
              </p>
            </div>
            {data.unreadCount > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  markRead(
                    data.notifications
                      .filter((notification) => !notification.read)
                      .map((notification) => notification.id),
                  )
                }
              >
                <CheckCheck />
                Mark all read
              </Button>
            ) : null}
          </div>
          <ReadFilters value={filter} onChange={setFilter} compact />
          {error ? (
            <p role="alert" className="px-4 pb-2 text-xs text-destructive">
              {error}
            </p>
          ) : null}
          <div className="max-h-80 overflow-y-auto px-3 pb-3">
            <NotificationFeed
              notifications={filteredNotifications.slice(0, 8)}
              now={data.now}
              onMarkRead={(id) => markRead([id])}
              compact
            />
          </div>
          {data.announcements.filter(
            (announcement) => Date.parse(announcement.expiresAt) >= data.now,
          ).length > 0 ? (
            <div className="border-t border-border px-4 py-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
                <Building2 className="size-3.5" />
                Department announcements
              </p>
              {data.announcements
                .filter(
                  (announcement) =>
                    Date.parse(announcement.expiresAt) >= data.now,
                )
                .slice(0, 2)
                .map((announcement) => (
                  <p
                    key={announcement.id}
                    className="truncate py-1 text-xs text-muted-foreground"
                  >
                    <span className="font-medium text-foreground">
                      {announcement.department}:
                    </span>{" "}
                    {announcement.title}
                  </p>
                ))}
            </div>
          ) : null}
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between border-t border-border px-4 py-3 text-sm font-medium text-primary hover:bg-muted/50"
          >
            View notification dashboard
            <ExternalLink className="size-4" />
          </Link>
        </section>
      ) : null}
    </div>
  );
}

export function NotificationDashboard({ user }: { user: MockUser }) {
  const data = useNotificationData(user);
  const [filter, setFilter] = useState<ReadFilter>("all");
  const [error, setError] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementError, setAnnouncementError] = useState("");
  const canCreateAnnouncement =
    user.role === "admin" || user.role === "department-head";
  const announcements = [...data.announcements].sort(
    (first, second) =>
      Date.parse(second.publishedAt) - Date.parse(first.publishedAt),
  );

  const activeAnnouncements = announcements.filter(
    (announcement) => Date.parse(announcement.expiresAt) >= data.now,
  );
  const expiredAnnouncements = announcements.filter(
    (announcement) => Date.parse(announcement.expiresAt) < data.now,
  );
  const filteredNotifications = filterNotifications(
    data.notifications,
    filter,
  ).slice(0, 30);

  function markRead(ids: string[]) {
    const result = markMockNotificationsRead(ids);
    setError(result.success ? "" : result.error);
  }

  function handleCreateAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const expiry = String(formData.get("expiresAt") ?? "");
    const result = createMockAnnouncement(
      {
        title: String(formData.get("title") ?? "").trim(),
        message: String(formData.get("message") ?? "").trim(),
        department: String(formData.get("department") ?? ""),
        expiresAt: expiry
          ? new Date(`${expiry}T23:59:59`).toISOString()
          : "",
      },
      user.name,
    );
    if (!result.success) {
      setAnnouncementError(result.error);
      setAnnouncementMessage("");
      return;
    }
    event.currentTarget.reset();
    setAnnouncementError("");
    setAnnouncementMessage("Announcement published.");
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div>
        <p className="text-xs font-semibold tracking-wide text-primary uppercase">
          Workspace updates
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          Notifications &amp; announcements
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {data.unreadCount} unread notification
          {data.unreadCount === 1 ? "" : "s"} · Ticket workflow and SLA activity
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <Surface>
            <SurfaceHeader
              title="Recent notifications"
              description="Ticket assignments, workflow changes, escalations, and SLA alerts."
            />
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <ReadFilters value={filter} onChange={setFilter} />
              {data.unreadCount > 0 ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    markRead(
                      data.notifications
                        .filter((notification) => !notification.read)
                        .map((notification) => notification.id),
                    )
                  }
                >
                  <CheckCheck />
                  Mark all as read
                </Button>
              ) : null}
            </div>
            {error ? (
              <p role="alert" className="px-5 pt-3 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <div className="p-4 sm:p-5">
              <NotificationFeed
                notifications={filteredNotifications}
                now={data.now}
                onMarkRead={(id) => markRead([id])}
              />
            </div>
          </Surface>
        </div>

        <div className="flex flex-col gap-6">
          {canCreateAnnouncement ? (
            <AnnouncementForm
              departments={data.departments}
              error={announcementError}
              message={announcementMessage}
              onSubmit={handleCreateAnnouncement}
            />
          ) : null}
          <AnnouncementSection
            title="Active announcements"
            announcements={activeAnnouncements}
            now={data.now}
          />
          <AnnouncementSection
            title="Expired announcements"
            announcements={expiredAnnouncements}
            now={data.now}
          />
        </div>
      </div>
    </div>
  );
}

function filterNotifications(
  notifications: MockNotification[],
  filter: ReadFilter,
) {
  if (filter === "unread") {
    return notifications.filter((notification) => !notification.read);
  }
  if (filter === "read") {
    return notifications.filter((notification) => notification.read);
  }
  return notifications;
}

function ReadFilters({
  value,
  onChange,
  compact = false,
}: {
  value: ReadFilter;
  onChange: (value: ReadFilter) => void;
  compact?: boolean;
}) {
  const filters: Array<{ value: ReadFilter; label: string }> = [
    { value: "all", label: "All" },
    { value: "unread", label: "Unread" },
    { value: "read", label: "Read" },
  ];
  return (
    <div
      role="group"
      aria-label="Filter notifications"
      className="flex items-center gap-1"
    >
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          aria-pressed={value === filter.value}
          onClick={() => onChange(filter.value)}
          className={`rounded-md px-2.5 py-1.5 text-xs font-medium ${
            value === filter.value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          } ${compact ? "px-2 py-1" : ""}`}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}

function NotificationFeed({
  notifications,
  now,
  onMarkRead,
  compact = false,
}: {
  notifications: MockNotification[];
  now: number;
  onMarkRead: (id: string) => void;
  compact?: boolean;
}) {
  if (notifications.length === 0) {
    return (
      <p className="px-2 py-8 text-center text-sm text-muted-foreground">
        No notifications in this view.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-border">
      {notifications.map((notification) => (
        <li
          key={notification.id}
          className={`flex gap-3 ${compact ? "py-3" : "py-4"} ${
            !notification.read ? "bg-primary/[0.03]" : ""
          }`}
        >
          <span
            className={`mt-1.5 size-2 shrink-0 rounded-full ${
              notification.read ? "bg-transparent" : "bg-primary"
            }`}
            aria-label={notification.read ? "Read" : "Unread"}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {notification.ticketId ? (
                <Link
                  href={`/tickets/${notification.ticketId}`}
                  onClick={() => onMarkRead(notification.id)}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {notification.title}
                </Link>
              ) : (
                <p className="text-sm font-semibold">{notification.title}</p>
              )}
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {categoryLabels[notification.category]}
              </span>
            </div>
            <p className="mt-1 text-sm leading-5 text-muted-foreground">
              {notification.message}
            </p>
            <time
              dateTime={notification.createdAt}
              className="mt-1 block text-xs text-muted-foreground"
            >
              {formatTimestamp(notification.createdAt, now)}
            </time>
          </div>
          {!notification.read ? (
            <button
              type="button"
              onClick={() => onMarkRead(notification.id)}
              aria-label={`Mark ${notification.title} as read`}
              title="Mark as read"
              className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Check className="size-4" />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function AnnouncementForm({
  departments,
  error,
  message,
  onSubmit,
}: {
  departments: ReturnType<typeof parseMockDepartmentsSnapshot>;
  error: string;
  message: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <Surface>
      <SurfaceHeader
        title="Create announcement"
        description="Available to department heads and admins."
      />
      {departments.length > 0 ? (
        <form className="space-y-3 p-4" onSubmit={onSubmit}>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Department
            <select
              name="department"
              required
              defaultValue=""
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="" disabled>
                Select a department
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.name}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Title
            <input
              name="title"
              required
              maxLength={100}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Message
            <textarea
              name="message"
              required
              minLength={2}
              maxLength={1000}
              rows={3}
              className="resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Expires on
            <input
              name="expiresAt"
              type="date"
              required
              min={new Date().toISOString().slice(0, 10)}
              className="h-9 rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {message ? (
            <p role="status" className="text-sm text-emerald-700">
              {message}
            </p>
          ) : null}
          <Button type="submit" className="w-full">
            <Plus />
            Publish announcement
          </Button>
        </form>
      ) : (
        <p className="p-4 text-sm text-muted-foreground">
          Add a department before publishing announcements.
        </p>
      )}
    </Surface>
  );
}

function AnnouncementSection({
  title,
  announcements,
  now,
}: {
  title: string;
  announcements: MockAnnouncement[];
  now: number;
}) {
  return (
    <Surface>
      <SurfaceHeader title={title} />
      {announcements.length > 0 ? (
        <ul className="divide-y divide-border px-4">
          {announcements.map((announcement) => (
            <li key={announcement.id} className="py-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold">{announcement.title}</h3>
                <span
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium ${
                    Date.parse(announcement.expiresAt) >= now
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {Date.parse(announcement.expiresAt) >= now
                    ? "Active"
                    : "Expired"}
                </span>
              </div>
              <p className="mt-2 text-sm leading-5 text-muted-foreground">
                {announcement.message}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {announcement.department} · {announcement.author}
              </p>
              <time
                dateTime={announcement.publishedAt}
                className="mt-1 block text-xs text-muted-foreground"
              >
                Published {formatTimestamp(announcement.publishedAt, now)}
              </time>
              <p className="mt-1 text-xs text-muted-foreground">
                Expires {formatTimestamp(announcement.expiresAt, now)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-4 py-8 text-center text-sm text-muted-foreground">
          No announcements in this section.
        </p>
      )}
    </Surface>
  );
}

function formatTimestamp(value: string, now: number) {
  const timestamp = Date.parse(value);
  if (now > 0 && timestamp <= now) {
    const minutes = Math.floor((now - timestamp) / 60_000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
  }
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}
