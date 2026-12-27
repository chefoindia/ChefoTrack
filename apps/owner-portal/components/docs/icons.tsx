import {
  BarChart3,
  Blocks,
  BookOpenCheck,
  Building2,
  CalendarCheck2,
  CircleHelp,
  ClipboardCheck,
  Clock,
  Contact,
  CreditCard,
  FileSignature,
  FileText,
  Hammer,
  HandCoins,
  Lock,
  Map,
  MapPinned,
  Palette,
  Palmtree,
  Rocket,
  Settings,
  ShieldCheck,
  Smartphone,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  BarChart3, Blocks, BookOpenCheck, Building2, CalendarCheck2, CircleHelp, ClipboardCheck, Clock, Contact, CreditCard, FileSignature, FileText,
  Hammer, HandCoins, Lock, Map, MapPinned, Palette, Palmtree, Rocket, Settings, ShieldCheck, Smartphone, Users, Wrench,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? FileText;
  return <I className={className} aria-hidden="true" />;
}
