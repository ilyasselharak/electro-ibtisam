"use client";

import { Link, useI18n } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** The mark: a saffron gift tag with a smile, on night blue. Same drawing as /icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={cn("size-9 shrink-0", className)}>
      <rect width="64" height="64" rx="16" fill="var(--night)" />
      <g transform="rotate(-12 32 32)">
        <path d="M21 17h28a5 5 0 0 1 5 5v20a5 5 0 0 1-5 5H21L10 36v-8z" fill="var(--sun)" />
        <circle cx="18.5" cy="32" r="3.4" fill="var(--night)" />
        <path d="M28.5 29.5q8.5 10 17 0" fill="none" stroke="var(--night)" strokeWidth="4.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Logo({ className, href = "/", compact }: { className?: string; href?: string; compact?: boolean }) {
  const { t } = useI18n();
  return (
    <Link href={href} className={cn("flex items-center gap-2.5", className)} aria-label={t.brand.homeLabel}>
      <LogoMark />
      <span className={cn("whitespace-nowrap font-heading text-[21px] font-bold leading-none tracking-[-0.03em]", compact && "max-[380px]:text-[17px]")}>{t.brand.name}</span>
    </Link>
  );
}
