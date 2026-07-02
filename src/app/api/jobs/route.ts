import { NextRequest, NextResponse } from "next/server";
import { queryJobs, type JobFilters } from "@/lib/jobs";
import { isCacheEmpty, runIngestion } from "@/lib/ingest";
import { RECENCY_BUCKETS, type RecencyBucketId } from "@/lib/constants";

export const dynamic = "force-dynamic";

/**
 * GET /api/jobs — the dashboard's sole data feed (PRD §5.2).
 *
 * Reads filtered postings from the local cache. On a cold cache it performs a
 * one-time lazy ingestion so the dashboard is never empty on first load; steady
 * state is driven by the 6-hour pulse.
 */
export async function GET(req: NextRequest) {
  if (await isCacheEmpty()) {
    await runIngestion();
  }

  const sp = req.nextUrl.searchParams;

  const recencyParam = sp.get("recency") as RecencyBucketId | null;
  const recency: RecencyBucketId =
    recencyParam && RECENCY_BUCKETS.some((b) => b.id === recencyParam) ? recencyParam : "1w";

  const tiers = (sp.get("tiers") ?? "1,2")
    .split(",")
    .map((t) => Number(t))
    .filter((t) => t === 1 || t === 2);

  const filters: JobFilters = {
    recency,
    tiers,
    minBasePay: Number(sp.get("minBasePay") ?? 0) || 0,
    highCompOnly: sp.get("highCompOnly") === "true",
    remoteOnly: sp.get("remoteOnly") === "true",
  };

  const payload = await queryJobs(filters);
  return NextResponse.json(payload);
}
