import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/", subtitle, invert }: { className?: string; href?: string; subtitle?: string; invert?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", className)} aria-label="ChefoTrack home">
      <Image src="/chefotech-logo.png" alt="" width={34} height={32} priority className="h-8 w-auto" />
      <span className="leading-tight">
        <span className={cn("block text-[15px] font-semibold tracking-tight", invert ? "text-white" : "text-ink")}>
          Chefo<span className={invert ? "text-accent-400" : "text-brand-500"}>Track</span>
        </span>
        {subtitle && <span className={cn("block text-[11px] font-medium", invert ? "text-white/70" : "text-muted")}>{subtitle}</span>}
      </span>
    </Link>
  );
}
