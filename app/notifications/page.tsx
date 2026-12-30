"use client";

import { useSyncExternalStore } from "react";
import { NotificationDashboard } from "@/components/notifications/notification-center";
import {
  getMockSessionSnapshot,
  parseMockUserSnapshot,
  subscribeToMockSession,
} from "@/lib/mock/auth";

export default function NotificationsPage() {
  const sessionSnapshot = useSyncExternalStore(
    subscribeToMockSession,
    getMockSessionSnapshot,
    () => null,
  );
  const user = parseMockUserSnapshot(sessionSnapshot);

  if (!user) {
    return (
      <div className="mx-auto max-w-7xl py-10 text-sm text-muted-foreground">
        Loading notifications…
      </div>
    );
  }
  return <NotificationDashboard user={user} />;
}
