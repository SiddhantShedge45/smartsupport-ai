export type TicketStatus =
  | "open"
  | "in_progress"
  | "pending"
  | "resolved"
  | "closed";

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type SlaStatus = "on_track" | "at_risk" | "breached";

export type TrendTone = "positive" | "negative" | "neutral";

export interface CurrentUser {
  name: string;
  email: string;
  role: string;
  initials: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
}

export interface KpiMetric {
  id: "total" | "open" | "resolved" | "sla";
  label: string;
  value: string;
  delta: string;
  tone: TrendTone;
  detail: string;
}

export interface ActivityPoint {
  date: string;
  opened: number;
  resolved: number;
}

export interface StatusSlice {
  status: string;
  count: number;
  color: string;
}

export interface Ticket {
  id: string;
  subject: string;
  requester: string;
  department: string;
  assignee: string;
  status: TicketStatus;
  priority: TicketPriority;
  slaStatus: SlaStatus;
  updatedAt: string;
}

export interface DepartmentWorkload {
  department: string;
  open: number;
  inProgress: number;
  capacity: number;
}

export interface OrganizationalInsight {
  id: string;
  category: string;
  title: string;
  description: string;
  signal: string;
  tone: "info" | "positive" | "warning";
}

export interface DashboardOverview {
  dataSourceLabel: string;
  user: CurrentUser;
  kpis: KpiMetric[];
  activity: ActivityPoint[];
  statusDistribution: StatusSlice[];
  recentTickets: Ticket[];
  departments: DepartmentWorkload[];
  insights: OrganizationalInsight[];
  notifications: NotificationItem[];
}
