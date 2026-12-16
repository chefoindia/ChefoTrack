import {
  BarChart3,
  BookOpenCheck,
  Building2,
  CalendarCheck2,
  ClipboardCheck,
  Coffee,
  CreditCard,
  FileClock,
  History,
  LayoutDashboard,
  LifeBuoy,
  UserPlus,
  Map,
  MapPinned,
  Palmtree,
  ScrollText,
  Settings,
  ShieldCheck,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Permission, Role } from "@chefotrack/shared-types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  perm?: Permission;
  roles?: Role[];
  section?: string;
  /** Shown only while this company feature is switched on (Settings → Features). */
  feature?: "zones" | "tasks" | "breaks" | "leaves" | "sops" | "attendance";
}

export const companyNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, section: "Overview" },
  { href: "/live", label: "Live map", icon: Map, perm: "tracking.view", section: "Overview" },
  { href: "/tasks", label: "Tasks", icon: ClipboardCheck, roles: ["company_owner", "company_admin", "supervisor"], section: "Overview", feature: "tasks" },
  { href: "/employees", label: "Employees", icon: Users, perm: "employees.view", section: "People" },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck2, perm: "attendance.view", section: "People", feature: "attendance" },
  { href: "/breaks", label: "Breaks", icon: Coffee, perm: "breaks.view", section: "People", feature: "breaks" },
  { href: "/leaves", label: "Leaves", icon: Palmtree, perm: "leaves.view", section: "People", feature: "leaves" },
  { href: "/history", label: "Location history", icon: History, perm: "history.view", section: "Places" },
  { href: "/zones", label: "Zones", icon: MapPinned, perm: "zones.view", section: "Places", feature: "zones" },
  { href: "/reports", label: "Reports", icon: BarChart3, perm: "reports.view", section: "Insights" },
  { href: "/users", label: "Team", icon: UsersRound, roles: ["company_owner", "company_admin"], section: "Company" },
  { href: "/sops", label: "SOPs", icon: BookOpenCheck, roles: ["company_owner", "company_admin", "supervisor"], section: "Company", feature: "sops" },
  { href: "/billing", label: "Billing", icon: CreditCard, roles: ["company_owner", "company_admin"], section: "Company" },
  { href: "/audit", label: "Audit log", icon: ScrollText, roles: ["company_owner", "company_admin"], section: "Company" },
  { href: "/settings", label: "Settings", icon: Settings, section: "Company" },
];

export const adminNav: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, section: "Platform" },
  { href: "/admin/companies", label: "Companies", icon: Building2, section: "Platform" },
  { href: "/admin/billing", label: "Billing", icon: CreditCard, section: "Platform" },
  { href: "/admin/leads", label: "Website leads", icon: UserPlus, section: "Platform" },
  { href: "/admin/support", label: "Support inbox", icon: LifeBuoy, section: "Platform" },
  { href: "/admin/audit", label: "Platform audit", icon: FileClock, section: "Platform" },
];

export const adminBadgeIcon = ShieldCheck;
