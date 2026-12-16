"use client";

import { Menu } from "@base-ui/react/menu";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  PanelLeft,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { sampleNotifications } from "@/lib/mock/dashboard";
import { getMockRoleLabel, type MockUser } from "@/lib/mock/auth";
import { cn } from "@/lib/utils";

const popupClass =
  "z-50 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none";

const itemClass =
  "flex cursor-default items-start gap-2 rounded-lg px-2.5 py-2 text-sm outline-none data-highlighted:bg-muted";

export function Topbar({
  user,
  onLogout,
  onToggleNavigation,
}: {
  user: MockUser;
  onLogout: () => void;
  onToggleNavigation: () => void;
}) {
  const unreadCount = sampleNotifications.filter((item) => item.unread).length;
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
      <Button
        variant="outline"
        size="icon"
        aria-label="Toggle navigation"
        onClick={onToggleNavigation}
      >
        <PanelLeft />
      </Button>
      <div className="hidden min-w-0 sm:block">
        <Breadcrumbs />
      </div>
      <label className="relative ml-auto flex min-w-0 flex-1 items-center sm:ml-0 sm:max-w-sm">
        <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
        <input
          type="search"
          aria-label="Search tickets and departments"
          placeholder="Search tickets..."
          className="h-9 w-full rounded-lg border border-border bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </label>
      <div className="flex shrink-0 items-center gap-2">
        <Menu.Root>
          <Menu.Trigger
            className="relative inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label={`Notifications, ${unreadCount} unread. Sample data.`}
          >
            <Bell className="size-4" />
            {unreadCount > 0 ? (
              <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-primary" />
            ) : null}
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="bottom" align="end" sideOffset={8}>
              <Menu.Popup className={cn(popupClass, "w-80")}>
                <div className="px-2.5 py-2">
                  <p className="text-sm font-semibold">Notifications</p>
                  <p className="text-xs text-muted-foreground">Sample data</p>
                </div>
                {sampleNotifications.map((item) => (
                  <Menu.Item key={item.id} className={itemClass}>
                    <span
                      className={cn(
                        "mt-1.5 size-1.5 shrink-0 rounded-full",
                        item.unread ? "bg-primary" : "bg-transparent",
                      )}
                    />
                    <span className="min-w-0">
                      <span className="block font-medium">{item.title}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {item.detail}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {item.time}
                      </span>
                    </span>
                  </Menu.Item>
                ))}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
        <Menu.Root>
          <Menu.Trigger
            className="inline-flex items-center gap-2 rounded-lg py-1 pr-1 pl-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="Account menu"
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {initials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm leading-tight font-medium">
                {user.name}
              </span>
              <span className="block text-xs text-muted-foreground">
                {getMockRoleLabel(user.role)}
              </span>
            </span>
            <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="bottom" align="end" sideOffset={8}>
              <Menu.Popup className={cn(popupClass, "w-64")}>
                <div className="px-2.5 py-2">
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Mock session · no backend connected.
                  </p>
                </div>
                <Menu.Item className={itemClass} disabled>
                  Profile
                </Menu.Item>
                <Menu.Item className={itemClass} disabled>
                  Preferences
                </Menu.Item>
                <Menu.Item className={itemClass} onClick={onLogout}>
                  Log out
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
    </header>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const current =
    pathname === "/tickets/new"
      ? "New ticket"
      : pathname === "/my-tickets"
        ? "My tickets"
        : pathname.startsWith("/tickets")
          ? "All tickets"
          : "Overview";

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <li className="hidden sm:block">SmartSupport</li>
        <li className="hidden sm:block" aria-hidden="true">
          <ChevronRight className="size-3.5" />
        </li>
        <li className="truncate font-medium text-foreground">{current}</li>
      </ol>
    </nav>
  );
}
