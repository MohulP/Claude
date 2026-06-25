import { prisma } from "@/lib/prisma";
import { resolveCompany } from "@/lib/tiers";
import { mapLevel } from "@/lib/level-sync";
import { extractSkills, extractComp } from "@/lib/insight-extraction";
import { assessComp } from "@/lib/comp";
import { computeMatchScore } from "@/lib/match-score";
import { getActiveResume, resumeSignals } from "@/lib/resume";
import { fetchLivePostings } from "@/lib/jsearch";
import { SEED_POSTINGS, type RawPosting } from "@/lib/seed-data";

/**
 * Automated Data Pulse / ingestion orchestrator (PRD §3.1, §5.1).
 *
 * One pass: gather raw postings from every available source, run each through
 * the Level-Sync → Insight-Extraction → Pay-Equity → Match-Score pipeline,
 * enforce the Dual-Tier Matrix + level gate, and upsert the survivors into the
 * local cache. The dashboard only ever reads the result of this pass.
 */

export interface IngestResult {
  runId: string;
  inserted: number;
  updated: number;
  dropped: number;
  considered: number;
  source: string;
}

export async function runIngestion(): Promise<IngestResult> {
  const live = await fetchLivePostings();
  // Local seed data is always included: it is both a fallback and the
  // historical substrate for comp backfill.
  const raw: RawPosting[] = [...live, ...SEED_POSTINGS];
  const source = live.length ? "jsearch+serpapi+seed" : "seed";

  const run = await prisma.ingestionRun.create({ data: { source, status: "running" } });

  const resume = await getActiveResume();
  const signals = resumeSignals(resume);

  let inserted = 0;
  let updated = 0;
  let dropped = 0;

  try {
    for (const post of raw) {
      // 1) Dual-Tier Matrix: keep only tracked companies.
      const company = resolveCompany(post.company);
      if (!company) {
        dropped++;
        continue;
      }

      // 2) Level-Sync: map title → universal ladder + validate against tier.
      const mapping = mapLevel(post.title, company.tier);
      if (!mapping.inTarget) {
        dropped++;
        continue;
      }

      // 3) Insight Extraction: skills + comp corridor.
      const skills = extractSkills(`${post.title}\n${post.description}`);
      const compRaw = extractComp(post.description);

      // 4) Pay-Equity: assess vs market, backfilling undisclosed ranges.
      const comp = assessComp(compRaw, company.tier, mapping.universalLevel);

      // 5) Match Score vs the active resume.
      const matchScore = computeMatchScore(
        {
          jobSkills: skills,
          jobTitle: post.title,
          normalizedTitle: mapping.normalizedTitle,
          universalLevel: mapping.universalLevel,
        },
        signals
      );

      const postedAt = new Date(Date.now() - post.postedHoursAgo * 3_600_000);

      const data = {
        source: post.externalId.startsWith("seed-") ? "seed" : post.externalId.split("-")[0]!,
        title: post.title,
        normalizedTitle: mapping.normalizedTitle,
        company: company.name,
        companyTier: company.tier,
        level: mapping.level,
        universalLevel: mapping.universalLevel,
        levelConfidence: mapping.confidence,
        location: post.location,
        remote: post.remote,
        url: post.url,
        descriptionRaw: post.description,
        skills: JSON.stringify(skills),
        baseMinCents: comp.baseMinCents,
        baseMaxCents: comp.baseMaxCents,
        compDisclosed: comp.compDisclosed,
        marketPercentile: comp.marketPercentile,
        topQuartile: comp.topQuartile,
        matchScore,
      };

      const existing = await prisma.jobPosting.findUnique({
        where: { externalId: post.externalId },
        select: { id: true },
      });

      if (existing) {
        // Preserve the original postedAt so recency buckets remain stable.
        await prisma.jobPosting.update({ where: { externalId: post.externalId }, data });
        updated++;
      } else {
        await prisma.jobPosting.create({ data: { ...data, externalId: post.externalId, postedAt } });
        inserted++;
      }
    }

    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: { status: "success", finishedAt: new Date(), inserted, updated },
    });
  } catch (err) {
    await prisma.ingestionRun.update({
      where: { id: run.id },
      data: { status: "error", finishedAt: new Date(), message: String(err) },
    });
    throw err;
  }

  return { runId: run.id, inserted, updated, dropped, considered: raw.length, source };
}

/** Recompute every cached posting's Match Score after a resume change. */
export async function recomputeMatchScores(): Promise<number> {
  const resume = await getActiveResume();
  const signals = resumeSignals(resume);
  const jobs = await prisma.jobPosting.findMany();

  for (const job of jobs) {
    const skills = safeParse(job.skills);
    const matchScore = computeMatchScore(
      {
        jobSkills: skills,
        jobTitle: job.title,
        normalizedTitle: job.normalizedTitle,
        universalLevel: job.universalLevel,
      },
      signals
    );
    await prisma.jobPosting.update({ where: { id: job.id }, data: { matchScore } });
  }
  return jobs.length;
}

function safeParse(s: string): string[] {
  try {
    return JSON.parse(s);
  } catch {
    return [];
  }
}

/** True when the cache has never been populated (used for lazy first-load seed). */
export async function isCacheEmpty(): Promise<boolean> {
  return (await prisma.jobPosting.count()) === 0;
}
