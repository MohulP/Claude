import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Whole-dollar currency, e.g. 22000000 cents → "$220,000". */
export function formatDollarsFromCents(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

/** Compact pay corridor, e.g. "$220,000 - $310,000". */
export function formatPayRange(
  minCents: number | null | undefined,
  maxCents: number | null | undefined
): string {
  if (minCents == null || maxCents == null) return "—";
  return `${formatDollarsFromCents(minCents)} - ${formatDollarsFromCents(maxCents)}`;
}

/** Human relative age, bucketed for the recency UI, e.g. "Today (4h ago)". */
export function formatPostedAge(postedAt: string | Date): string {
  const then = new Date(postedAt).getTime();
  const hours = Math.max(0, Math.round((Date.now() - then) / 3_600_000));
  if (hours < 24) return `Today (${hours}h ago)`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.round(days / 7);
  if (days < 31) return `${weeks}w ago`;
  return `${Math.round(days / 30)}mo ago`;
}

/** Absolute timestamp for the "Last Sync" header, e.g. "2026-06-24 18:00". */
export function formatSyncTime(iso: string | null | undefined): string {
  if (!iso) return "never";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
