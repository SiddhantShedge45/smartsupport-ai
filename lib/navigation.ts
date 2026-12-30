import {
  BarChart3,
  Building2,
  BrainCircuit,
  ClipboardList,
  FileText,
  Gauge,
  LayoutDashboard,
  Settings,
  Ticket,
  Tickets,
  type LucideIcon,
} from "lucide-react";
import { mockRoles, type MockRole } from "@/lib/mock/auth";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  enabled: boolean;
  roles: readonly MockRole[];
}

const allRoles = mockRoles.map((role) => role.id);

export const mainNav: NavItem[] = [
  {
    label: "Overview",
    href: "/",
    icon: LayoutDashboard,
    enabled: true,
    roles: allRoles,
  },
  {
    label: "My Tickets",
    href: "/my-tickets",
    icon: Ticket,
    enabled: true,
    roles: ["user"],
  },
  {
    label: "All Tickets",
    href: "/tickets",
    icon: Tickets,
    enabled: true,
    roles: ["support-team", "department-head", "hr-manager", "ceo", "admin"],
  },
  {
    label: "Teams & Departments",
    href: "/teams",
    icon: Building2,
    enabled: true,
    roles: ["department-head", "hr-manager", "ceo", "admin"],
  },
  {
    label: "Assignments",
    href: "/assignments",
    icon: ClipboardList,
    enabled: true,
    roles: ["support-team", "department-head", "admin"],
  },
  {
    label: "SLA & Escalations",
    href: "/sla",
    icon: Gauge,
    enabled: true,
    roles: ["support-team", "department-head", "hr-manager", "ceo", "admin"],
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    enabled: false,
    roles: ["department-head", "ceo", "admin"],
  },
  {
    label: "Organizational Intelligence",
    href: "/organizational-intelligence",
    icon: BrainCircuit,
    enabled: true,
    roles: ["department-head", "hr-manager", "ceo", "admin"],
  },
  {
    label: "Reports",
    href: "/reports",
    icon: FileText,
    enabled: false,
    roles: ["support-team", "department-head", "hr-manager", "ceo", "admin"],
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    enabled: false,
    roles: allRoles,
  },
];
