/* The documentation categories, in the order the sidebar shows them. Keys match the
   folders under content/docs and the `category` of every article. */

export interface DocCategory {
  key: string;
  title: string;
  description: string;
  /** lucide icon name, picked in the UI. */
  icon: string;
  group: "Start here" | "Your team" | "Places" | "Work" | "Business" | "Administration" | "Help";
}

export const CATEGORIES: DocCategory[] = [
  { key: "getting-started", title: "Getting started", description: "Register your company, set it up and get your first employee checked in.", icon: "Rocket", group: "Start here" },
  { key: "field-app", title: "ChefoTrack Field app", description: "The Android app your employees use to check in, take breaks, apply for leave and do tasks.", icon: "Smartphone", group: "Start here" },
  { key: "company", title: "Company & organization", description: "Company profile, logo, address, departments, designations and who reports to whom.", icon: "Building2", group: "Your team" },
  { key: "employees", title: "Employees", description: "Add and invite employees, edit their details, reset passwords, deactivate or remove them.", icon: "Users", group: "Your team" },
  { key: "users-roles", title: "Team, roles & permissions", description: "Owners, admins, supervisors, managers and accountants, and what each can do.", icon: "ShieldCheck", group: "Your team" },
  { key: "attendance", title: "Attendance & breaks", description: "Check-in and check-out, working hours, late and early marks, corrections and breaks.", icon: "CalendarCheck2", group: "Your team" },
  { key: "shifts", title: "Shifts, working days & holidays", description: "Shift times, grace periods, weekly offs and holidays that attendance is measured against.", icon: "Clock", group: "Your team" },
  { key: "leaves", title: "Leave management", description: "Leave types, applying from the app, approving and rejecting, and leave history.", icon: "Palmtree", group: "Your team" },
  { key: "location", title: "Live location tracking", description: "The live map, location history and routes, GPS accuracy and privacy.", icon: "Map", group: "Places" },
  { key: "zones", title: "Work zones & geofencing", description: "Mark work sites on the map, see who is inside, and check-in rules for zones.", icon: "MapPinned", group: "Places" },
  { key: "tasks", title: "Tasks", description: "Assign work with a deadline and get photo proof back from the field.", icon: "ClipboardCheck", group: "Work" },
  { key: "sops", title: "SOPs", description: "Your standard operating procedures, open on every employee's phone.", icon: "BookOpenCheck", group: "Work" },
  { key: "reports", title: "Reports & analytics", description: "Dashboard figures and reports: what each number means and how it is worked out.", icon: "BarChart3", group: "Work" },
  { key: "customers", title: "Customers", description: "Customers, contacts, service locations, GSTIN, history and statements.", icon: "Contact", group: "Business" },
  { key: "quotations", title: "Quotations", description: "Create, send, revise and get approval for quotations with GST.", icon: "FileSignature", group: "Business" },
  { key: "work-orders", title: "Work orders", description: "Turn approved quotations into jobs, record actual work and extra work.", icon: "Hammer", group: "Business" },
  { key: "invoices", title: "Invoices & credit notes", description: "GST tax invoices, advances, balances, cancellation and credit notes.", icon: "FileText", group: "Business" },
  { key: "payments", title: "Payments, receipts & refunds", description: "Record and confirm payments, receipts, refunds and financial reports.", icon: "HandCoins", group: "Business" },
  { key: "pdf-templates", title: "Document designs", description: "Change how your quotations, invoices and receipts look as PDFs.", icon: "Palette", group: "Business" },
  { key: "modules", title: "Modules", description: "Switch modules on or off, what depends on what, and what happens to your data.", icon: "Blocks", group: "Administration" },
  { key: "settings", title: "Settings & administration", description: "Every settings page in the Owner Portal, field by field.", icon: "Settings", group: "Administration" },
  { key: "subscription", title: "ChefoTrack plan & billing", description: "Price per employee, the free trial, paid modules and your monthly bill.", icon: "CreditCard", group: "Administration" },
  { key: "security-privacy", title: "Security & privacy", description: "Passwords, sign-in, data isolation, location privacy and account deletion.", icon: "Lock", group: "Administration" },
  { key: "troubleshooting", title: "Troubleshooting", description: "Something is not working? Step-by-step fixes for common problems.", icon: "Wrench", group: "Help" },
  { key: "faq", title: "Frequently asked questions", description: "Short answers to the questions owners and employees ask most.", icon: "CircleHelp", group: "Help" },
];

export const categoryOf = (key: string) => CATEGORIES.find((c) => c.key === key);
