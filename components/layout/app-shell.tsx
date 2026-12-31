"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { LifeBuoy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Topbar } from "@/components/layout/topbar";
import { mainNav } from "@/lib/navigation";
import {
  getMockRoleLabel,
  getMockRolePath,
  logoutMockUser,
  getMockSessionSnapshot,
  parseMockUserSnapshot,
  subscribeToMockSession,
  type MockUser,
} from "@/lib/mock/auth";
import { cn } from "@/lib/utils";

const serverSessionSnapshot = "__server-session-snapshot__";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const sessionSnapshot = useSyncExternalStore(
    subscribeToMockSession,
    getMockSessionSnapshot,
    () => serverSessionSnapshot,
  );
  const user = parseMockUserSnapshot(sessionSnapshot);

  useEffect(() => {
    if (sessionSnapshot === serverSessionSnapshot) return;
    const currentUser = parseMockUserSnapshot(sessionSnapshot);

    if (pathname === "/login") {
      if (currentUser) router.replace(getMockRolePath(currentUser.role));
      return;
    }
    if (!currentUser) {
      router.replace("/login");
      return;
    }
    const rolePath = getMockRolePath(currentUser.role);
    const isRoleRoute =
      pathname === rolePath || pathname.startsWith(`${rolePath}/`);
    const canManageTicketQueue = mainNav.some(
      (item) =>
        item.href === "/tickets" && item.roles.includes(currentUser.role),
    );
    const isOwnTicketDetail =
      currentUser.role === "user" &&
      pathname.startsWith("/tickets/") &&
      pathname !== "/tickets/new";
    const isTicketRoute =
      (pathname === "/my-tickets" && currentUser.role === "user") ||
      (pathname === "/tickets" && canManageTicketQueue) ||
      ((pathname === "/tickets/new" || isOwnTicketDetail) &&
        (canManageTicketQueue || currentUser.role === "user")) ||
      (pathname.startsWith("/tickets/") &&
        pathname !== "/tickets/new" &&
        canManageTicketQueue);
    const isTeamsRoute =
      pathname === "/teams" &&
      mainNav.some(
        (item) => item.href === "/teams" && item.roles.includes(currentUser.role),
      );
    const isAssignmentsRoute =
      pathname === "/assignments" &&
      mainNav.some(
        (item) =>
          item.href === "/assignments" &&
          item.roles.includes(currentUser.role),
      );
    const isSlaRoute =
      pathname === "/sla" &&
      mainNav.some(
        (item) => item.href === "/sla" && item.roles.includes(currentUser.role),
      );
    const isNotificationsRoute = pathname === "/notifications";
    const isOrganizationalIntelligenceRoute =
      pathname === "/organizational-intelligence" &&
      mainNav.some(
        (item) =>
          item.href === "/organizational-intelligence" &&
          item.roles.includes(currentUser.role),
      );
    if (
      !isRoleRoute &&
      !isTicketRoute &&
      !isTeamsRoute &&
      !isAssignmentsRoute &&
      !isSlaRoute &&
      !isNotificationsRoute &&
      !isOrganizationalIntelligenceRoute
    ) {
      router.replace(getMockRolePath(currentUser.role));
    }
  }, [pathname, router, sessionSnapshot]);

  function toggleNavigation() {
    if (window.matchMedia("(min-width: 1024px)").matches) {
      setCollapsed((current) => !current);
      return;
    }
    setMobileOpen((current) => !current);
  }

  function handleLogout() {
    logoutMockUser();
    router.replace("/login");
  }

  if (pathname === "/login") return children;
  if (!user) {
    return (
      <>
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          Loading workspace…
        </div>
        <div hidden>{children}</div>
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar user={user} collapsed={collapsed} />
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-slate-900/40"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          />
          <Sidebar
            user={user}
            mobile
            onNavigate={() => setMobileOpen(false)}
            onClose={() => setMobileOpen(false)}
          />
        </div>
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          user={user}
          onLogout={handleLogout}
          onToggleNavigation={toggleNavigation}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

function Sidebar({
  user,
  collapsed = false,
  mobile = false,
  onNavigate,
  onClose,
}: {
  user: MockUser;
  collapsed?: boolean;
  mobile?: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "flex h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar",
        mobile
          ? "relative z-50 w-72"
          : "sticky top-0 hidden lg:flex",
        !mobile && (collapsed ? "w-[4.5rem]" : "w-64"),
      )}
    >
      <div
        className={cn(
          "flex h-16 items-center border-b border-sidebar-border px-3",
          collapsed && !mobile ? "justify-center" : "justify-between",
        )}
      >
        <Link
          href={getMockRolePath(user.role)}
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LifeBuoy className="size-4" />
          </span>
          {collapsed && !mobile ? null : (
            <span className="text-sm font-semibold tracking-tight text-foreground">
              SmartSupport
            </span>
          )}
        </Link>
        {mobile ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Close navigation"
            onClick={onClose}
          >
            <X />
          </Button>
        ) : null}
      </div>
      <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 p-3">
        {mainNav
          .filter((item) => item.roles.includes(user.role))
          .map((item) => {
            const Icon = item.icon;
            const itemHref =
              item.label === "Overview"
                ? getMockRolePath(user.role)
                : item.href;
            const active =
              item.enabled &&
              (item.label === "Overview"
                ? pathname.startsWith("/dashboard/")
                : pathname === item.href ||
                  (item.label === "Teams & Departments" &&
                    pathname.startsWith("/teams")) ||
                  (item.label === "Assignments" &&
                    pathname.startsWith("/assignments")) ||
                  (item.label === "SLA & Escalations" &&
                    pathname.startsWith("/sla")) ||
                  (item.label === "Organizational Intelligence" &&
                    pathname.startsWith("/organizational-intelligence")) ||
                  (item.label === "All Tickets" &&
                    pathname.startsWith("/tickets/")));
            const itemClass = cn(
              "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium",
              collapsed && !mobile && "justify-center px-0",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground",
              item.enabled
                ? "hover:bg-muted"
                : "cursor-not-allowed text-muted-foreground",
            );

            if (!item.enabled) {
              return (
                <span
                  key={item.label}
                  className={itemClass}
                  aria-disabled="true"
                  title="Available in a later release"
                >
                  <Icon className="size-4 shrink-0" />
                  {collapsed && !mobile ? null : (
                    <>
                      <span className="truncate">{item.label}</span>
                      <span className="ml-auto text-[10px] font-medium tracking-wide uppercase text-muted-foreground">
                        Soon
                      </span>
                    </>
                  )}
                </span>
              );
            }

            return (
              <Link
                key={item.label}
                href={itemHref}
                title={item.label}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
                className={itemClass}
              >
                <Icon className="size-4 shrink-0" />
                {collapsed && !mobile ? null : <span>{item.label}</span>}
              </Link>
            );
          })}
      </nav>
      {collapsed && !mobile ? null : (
        <p className="px-4 pb-4 text-xs text-muted-foreground">
          Sample workspace · {getMockRoleLabel(user.role)}
        </p>
      )}
    </aside>
  );
}
