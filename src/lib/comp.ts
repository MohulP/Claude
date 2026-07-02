import { Tier } from "@/lib/tiers";

/**
 * Dynamic Pay-Equity Tracker (PRD §3.2.D) + undisclosed-comp backfill (PRD §6).
 *
 * A small, crowd-sourced-style reference table of Bay Area base-salary
 * distributions per tier + universal level (stand-in for a live Levels.fyi
 * feed). Figures are p25 / p50 / p75 of *base* salary, in whole dollars.
 */

interface MarketBand {
  p25: number;
  p50: number;
  p75: number;
}

// Keyed by `${tier}:${universalLevel}`.
const MARKET_TABLE: Record<string, MarketBand> = {
  "1:5": { p25: 185_000, p50: 205_000, p75: 230_000 },
  "1:6": { p25: 225_000, p50: 255_000, p75: 290_000 },
  "2:6": { p25: 210_000, p50: 235_000, p75: 265_000 },
  "2:7": { p25: 250_000, p50: 285_000, p75: 325_000 },
};

function band(tier: Tier, universalLevel: number): MarketBand {
  return (
    MARKET_TABLE[`${tier}:${universalLevel}`] ?? { p25: 180_000, p50: 210_000, p75: 250_000 }
  );
}

export interface CompAssessment {
  baseMinCents: number | null;
  baseMaxCents: number | null;
  compDisclosed: boolean;
  /** Estimated market percentile of the range's top of band (0..100). */
  marketPercentile: number;
  /** True when the range sits in the upper quartile of market (PRD §3.2.D). */
  topQuartile: boolean;
}

/**
 * Assess a posting's compensation against market. When the posting omits a
 * range, backfill from the tier/level p25–p75 band and mark it undisclosed so
 * the UI can render the `[Disclosed Upon Request]` flag (PRD §6).
 */
export function assessComp(
  input: { baseMinCents: number | null; baseMaxCents: number | null; disclosed: boolean },
  tier: Tier,
  universalLevel: number
): CompAssessment {
  const b = band(tier, universalLevel);

  let baseMinCents = input.baseMinCents;
  let baseMaxCents = input.baseMaxCents;
  const compDisclosed = input.disclosed && baseMinCents != null && baseMaxCents != null;

  if (!compDisclosed) {
    // Historical local-data backfill for this firm's specific tier level.
    baseMinCents = b.p25 * 100;
    baseMaxCents = b.p75 * 100;
  }

  const topDollars = (baseMaxCents ?? b.p50 * 100) / 100;
  const marketPercentile = percentileOf(topDollars, b);
  const topQuartile = compDisclosed && topDollars >= b.p75;

  return { baseMinCents, baseMaxCents, compDisclosed, marketPercentile, topQuartile };
}

/** Piecewise-linear percentile estimate of a base figure within a band. */
function percentileOf(dollars: number, b: MarketBand): number {
  if (dollars <= b.p25) return Math.max(5, Math.round((dollars / b.p25) * 25));
  if (dollars <= b.p50) return 25 + Math.round(((dollars - b.p25) / (b.p50 - b.p25)) * 25);
  if (dollars <= b.p75) return 50 + Math.round(((dollars - b.p50) / (b.p75 - b.p50)) * 25);
  return Math.min(99, 75 + Math.round(((dollars - b.p75) / b.p75) * 25));
}
