/** Shared constants for ApexTrack. */

/** Automated refresh cadence — exactly 6 hours (PRD §3.1, §5.2). */
export const REFRESH_INTERVAL_MS = 21_600_000; // 6 * 60 * 60 * 1000

/**
 * Granular Recency Buckets (PRD §3.1). Each bucket is an inclusive upper bound,
 * in days, on a posting's age.
 */
export const RECENCY_BUCKETS = [
  { id: "today", label: "Today", maxAgeDays: 1 },
  { id: "1w", label: "1 Week Old", maxAgeDays: 7 },
  { id: "2w", label: "2 Weeks Old", maxAgeDays: 14 },
  { id: "1m", label: "1 Month Old", maxAgeDays: 31 },
] as const;

export type RecencyBucketId = (typeof RECENCY_BUCKETS)[number]["id"];

export function bucketMaxAgeDays(id: RecencyBucketId): number {
  return RECENCY_BUCKETS.find((b) => b.id === id)?.maxAgeDays ?? 31;
}

/** Selectable minimum base-pay thresholds for the sidebar (US dollars). */
export const MIN_BASE_PAY_OPTIONS = [0, 150_000, 180_000, 200_000, 250_000] as const;

/** Search query parameters used against upstream job sources (PRD §5.1). */
export const SEARCH_QUERY =
  '("Product Manager" OR "Technical Product Manager") AND ("San Francisco" OR "Sunnyvale" OR "Palo Alto" OR "San Jose")';

export const BAY_AREA_LOCATIONS = [
  "San Francisco",
  "Sunnyvale",
  "Palo Alto",
  "San Jose",
  "Mountain View",
  "Menlo Park",
  "Cupertino",
];
