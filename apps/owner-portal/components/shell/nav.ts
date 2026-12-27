import { BookOpen,
  BarChart3,
  BookOpenCheck,
  Building2,
  CalendarCheck2,
  ClipboardCheck,
  Coffee,
  CreditCard,
  Contact,
  FileSignature,
  FileText,
  HandCoins,
  Hammer,
  Palette,
  ReceiptText,
  Undo2,
  Wallet,
  PieChart,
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
  /** Hidden under "See more" in its section until opened (or its page is open). */
  more?: boolean;
  /** Shown only while this company feature is switched on (Settings → Features). */
  feature?: "zones" | "tasks" | "breaks" | "leaves" | "sops" | "attendance" | "customers" | "billing" | "tracking" | "workforce" | "quotations" | "workOrders" | "invoices" | "payments" | "creditNotes" | "financeReports";
  /** Shown when the user holds any one of these. */
  anyPerm?: Permission[];
}

export const companyNav: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, section: "Overview", roles: ["company_owner", "company_admin", "supervisor"], feature: "workforce" },
  { href: "/live", label: "Live map", icon: Map, perm: "tracking.view", section: "Overview", feature: "tracking" },
  { href: "/tasks", label: "Tasks", icon: ClipboardCheck, roles: ["company_owner", "company_admin", "supervisor"], section: "Overview", feature: "tasks" },
  { href: "/employees", label: "Employees", icon: Users, perm: "employees.view", section: "People", feature: "workforce" },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck2, perm: "attendance.view", section: "People", feature: "attendance" },
  { href: "/breaks", label: "Breaks", icon: Coffee, perm: "breaks.view", section: "People", feature: "breaks" },
  { href: "/leaves", label: "Leaves", icon: Palmtree, perm: "leaves.view", section: "People", feature: "leaves" },
  { href: "/business/quotations", label: "Quotations", icon: FileSignature, section: "Business", feature: "quotations", perm: "quotations.view" },
  { href: "/business/work-orders", label: "Work orders", icon: Hammer, section: "Business", feature: "workOrders", perm: "workorders.view" },
  { href: "/business/invoices", label: "Invoices", icon: FileText, section: "Business", feature: "invoices", perm: "invoices.view" },
  { href: "/business", label: "Business overview", icon: Wallet, section: "Business", feature: "billing", anyPerm: ["invoices.view", "quotations.view", "payments.view", "workorders.view"] },
  { href: "/business/customers", label: "Customers", icon: Contact, section: "Business", more: true, feature: "customers", anyPerm: ["customers.view", "quotations.view", "invoices.view"] },
  { href: "/business/payments", label: "Payments", icon: HandCoins, section: "Business", more: true, feature: "payments", perm: "payments.view" },
  { href: "/business/credit-notes", label: "Credit notes & refunds", icon: Undo2, section: "Business", more: true, feature: "creditNotes", perm: "invoices.view" },
  { href: "/business/reports", label: "Financial reports", icon: PieChart, section: "Business", more: true, feature: "financeReports", perm: "finance.reports" },
  { href: "/business/templates", label: "Document designs", icon: Palette, section: "Business", more: true, feature: "billing", perm: "templates.manage" },
  { href: "/business/settings", label: "Billing settings", icon: ReceiptText, section: "Business", more: true, feature: "billing", perm: "finance.settings" },
  { href: "/history", label: "Location history", icon: History, perm: "history.view", section: "Places", feature: "tracking" },
  { href: "/zones", label: "Zones", icon: MapPinned, perm: "zones.view", section: "Places", feature: "zones" },
  { href: "/reports", label: "Reports", icon: BarChart3, perm: "reports.view", section: "Insights", feature: "workforce" },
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
  { href: "/admin/docs", label: "Documentation", icon: BookOpen, section: "Platform" },
  { href: "/admin/audit", label: "Platform audit", icon: FileClock, section: "Platform" },
];

export const adminBadgeIcon = ShieldCheck;
