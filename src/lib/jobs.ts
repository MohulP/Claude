import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { bucketMaxAgeDays, type RecencyBucketId } from "@/lib/constants";

/**
 * Read-side query layer (PRD §5.2). The dashboard consumes exclusively from the
 * local cache through these helpers — it never touches an upstream API on render.
 */

export interface JobFilters {
  recency: RecencyBucketId;
  tiers: number[]; // subset of [1, 2]
  minBasePay: number; // dollars
  highCompOnly: boolean;
  remoteOnly: boolean;
}

export interface JobDTO {
  id: string;
  title: string;
  normalizedTitle: string;
  company: string;
  companyTier: number;
  level: string;
  levelConfidence: number;
  location: string;
  remote: boolean;
  postedAt: string;
  url: string;
  skills: string[];
  baseMinCents: number | null;
  baseMaxCents: number | null;
  compDisclosed: boolean;
  marketPercentile: number | null;
  topQuartile: boolean;
  matchScore: number;
}

export interface JobsPayload {
  jobs: JobDTO[];
  metrics: { total: number; tier1: number; tier2: number };
  lastSync: string | null;
}

export async function queryJobs(filters: JobFilters): Promise<JobsPayload> {
  const maxAgeDays = bucketMaxAgeDays(filters.recency);
  const cutoff = new Date(Date.now() - maxAgeDays * 86_400_000);

  const where: Prisma.JobPostingWhereInput = {
    postedAt: { gte: cutoff },
    companyTier: { in: filters.tiers.length ? filters.tiers : [1, 2] },
  };

  if (filters.remoteOnly) where.remote = true;
  if (filters.highCompOnly) where.topQuartile = true;
  if (filters.minBasePay > 0) {
    // Compare against the top of the band so undisclosed (backfilled) ranges
    // are judged on their historical p75 too.
    where.baseMaxCents = { gte: filters.minBasePay * 100 };
  }

  const rows = await prisma.jobPosting.findMany({
    where,
    orderBy: [{ matchScore: "desc" }, { postedAt: "desc" }],
  });

  const jobs: JobDTO[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    normalizedTitle: r.normalizedTitle,
    company: r.company,
    companyTier: r.companyTier,
    level: r.level,
    levelConfidence: r.levelConfidence,
    location: r.location,
    remote: r.remote,
    postedAt: r.postedAt.toISOString(),
    url: r.url,
    skills: safeParse(r.skills),
    baseMinCents: r.baseMinCents,
    baseMaxCents: r.baseMaxCents,
    compDisclosed: r.compDisclosed,
    marketPercentile: r.marketPercentile,
    topQuartile: r.topQuartile,
    matchScore: r.matchScore,
  }));

  const lastRun = await prisma.ingestionRun.findFirst({
    where: { status: "success" },
    orderBy: { finishedAt: "desc" },
    select: { finishedAt: true },
  });

  return {
    jobs,
    metrics: {
      total: jobs.length,
      tier1: jobs.filter((j) => j.companyTier === 1).length,
      tier2: jobs.filter((j) => j.companyTier === 2).length,
    },
    lastSync: lastRun?.finishedAt?.toISOString() ?? null,
  };
}

function safeParse(s: string): string[] {
  try {
    return JSON.parse(s);
  } catch {
    return [];
  }
}
