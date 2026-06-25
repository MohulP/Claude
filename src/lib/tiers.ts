/**
 * Dual-Tier Matrix (PRD §3.1).
 *
 * The canonical list of companies ApexTrack tracks, partitioned into two tiers,
 * each with a strict set of acceptable universal IC levels:
 *
 *   Tier 1 → enforces L5 / L6 targets
 *   Tier 2 → enforces L6 / L7 targets
 *
 * The Level-Sync engine maps an arbitrary posting onto the universal ladder and
 * a posting is only admitted to the dashboard when its mapped level falls inside
 * its company's target set.
 */

export type Tier = 1 | 2;

export interface TierConfig {
  /** Universal ladder rungs accepted for this tier. */
  targetLevels: number[];
  label: string;
}

export const TIER_CONFIG: Record<Tier, TierConfig> = {
  1: { targetLevels: [5, 6], label: "Tier 1 (L5/L6)" },
  2: { targetLevels: [6, 7], label: "Tier 2 (L6/L7)" },
};

interface CompanyDef {
  tier: Tier;
  /** Alternate names / aliases that may appear in raw postings. */
  aliases?: string[];
}

/**
 * Tier 1 companies enforce L5/L6; Tier 2 companies enforce L6/L7. The seed set
 * from the PRD is extended with a handful of well-known peers per tier so the
 * matrix is realistic without being exhaustive.
 */
export const COMPANIES: Record<string, CompanyDef> = {
  // --- Tier 1 ---
  Apple: { tier: 1 },
  Google: { tier: 1, aliases: ["Alphabet", "Google DeepMind", "DeepMind"] },
  OpenAI: { tier: 1 },
  Meta: { tier: 1, aliases: ["Facebook", "Meta Platforms"] },
  Anthropic: { tier: 1 },
  Nvidia: { tier: 1, aliases: ["NVIDIA"] },

  // --- Tier 2 ---
  Walmart: { tier: 2, aliases: ["Walmart Global Tech", "Walmart Labs"] },
  Adobe: { tier: 2 },
  Intuit: { tier: 2 },
  Salesforce: { tier: 2, aliases: ["Slack"] },
  Workday: { tier: 2 },
  Atlassian: { tier: 2 },
};

const ALIAS_INDEX: Map<string, string> = (() => {
  const idx = new Map<string, string>();
  for (const [canonical, def] of Object.entries(COMPANIES)) {
    idx.set(canonical.toLowerCase(), canonical);
    for (const alias of def.aliases ?? []) idx.set(alias.toLowerCase(), canonical);
  }
  return idx;
})();

/**
 * Resolve a raw company string from a posting to a canonical, tracked company.
 * Returns `null` when the company is not part of the tracked matrix — such
 * postings are dropped during ingestion.
 */
export function resolveCompany(raw: string): { name: string; tier: Tier } | null {
  if (!raw) return null;
  const needle = raw.trim().toLowerCase();

  // Exact match first, then substring (handles "Google LLC", "Adobe Inc.").
  const exact = ALIAS_INDEX.get(needle);
  if (exact) return { name: exact, tier: COMPANIES[exact]!.tier };

  for (const [alias, canonical] of ALIAS_INDEX) {
    if (needle.includes(alias)) return { name: canonical, tier: COMPANIES[canonical]!.tier };
  }
  return null;
}

/** Whether a universal level is acceptable for the given tier. */
export function isLevelInTarget(tier: Tier, universalLevel: number): boolean {
  return TIER_CONFIG[tier].targetLevels.includes(universalLevel);
}

export function tierCompanies(tier: Tier): string[] {
  return Object.entries(COMPANIES)
    .filter(([, def]) => def.tier === tier)
    .map(([name]) => name);
}
