/**
 * Insight Extraction Layer (PRD §3.1).
 *
 * Distills messy JD text into (a) a compact set of high-level required skills
 * and (b) a transparent base-compensation corridor. In production this is the
 * seam where an LLM parse would slot in; here it is a fast, deterministic
 * keyword + regex extractor so the pipeline runs with no external dependency
 * and no JD text ever leaves the box.
 */

/** Canonical skill vocabulary → detection patterns. Order is display order. */
const SKILL_PATTERNS: { skill: string; pattern: RegExp }[] = [
  { skill: "AI Orchestration", pattern: /\b(ai orchestration|agent orchestration|orchestrat\w*)\b/i },
  { skill: "Agentic Systems", pattern: /\b(agentic|ai agents?|autonomous agents?)\b/i },
  { skill: "GenAI / LLMs", pattern: /\b(genai|generative ai|llm|large language model|foundation model)\b/i },
  { skill: "RAG", pattern: /\b(rag|retrieval[- ]augmented)\b/i },
  { skill: "ML Platforms", pattern: /\b(ml platform|machine learning|ml infrastructure|mlops)\b/i },
  { skill: "Distributed Systems", pattern: /\b(distributed systems?|scalab\w+|high[- ]availability)\b/i },
  { skill: "Core Platform", pattern: /\b(platform|core infrastructure|developer platform)\b/i },
  { skill: "APIs", pattern: /\b(api|apis|sdk|developer experience)\b/i },
  { skill: "Data / Analytics", pattern: /\b(data platform|analytics|experimentation|a\/b test)\b/i },
  { skill: "Cloud / Infra", pattern: /\b(cloud|kubernetes|aws|gcp|azure|infra\w*)\b/i },
  { skill: "Payments / Fintech", pattern: /\b(payments?|fintech|billing|monetization)\b/i },
  { skill: "Growth", pattern: /\b(growth|acquisition|activation|funnel)\b/i },
  { skill: "0→1 Product", pattern: /\b(0[- ]?to[- ]?1|0[→-]1|zero to one|greenfield|new product)\b/i },
  { skill: "Roadmap Strategy", pattern: /\b(roadmap|product strategy|product vision)\b/i },
  { skill: "Cross-functional Leadership", pattern: /\b(cross[- ]functional|stakeholder|leadership)\b/i },
];

/**
 * Extract a deduplicated, ranked list of high-level skills from a JD.
 * Always returns at least a couple of entries so cards are never empty.
 */
export function extractSkills(text: string): string[] {
  const found: string[] = [];
  for (const { skill, pattern } of SKILL_PATTERNS) {
    if (pattern.test(text) && !found.includes(skill)) found.push(skill);
  }
  if (found.length === 0) found.push("Roadmap Strategy", "Cross-functional Leadership");
  return found.slice(0, 6);
}

export interface CompCorridor {
  baseMinCents: number | null;
  baseMaxCents: number | null;
  disclosed: boolean;
}

/**
 * Parse a base-compensation corridor from JD text. Handles the common US salary
 * disclosure shapes:
 *   "$220,000 - $310,000", "$220K–$310K", "between $220,000 and $310,000".
 * Returns `disclosed: false` when no explicit range is present (PRD §6) so the
 * ingestion layer can backfill from tier/level historical averages.
 */
export function extractComp(text: string): CompCorridor {
  const normalized = text.replace(/[‒-―]/g, "-"); // unify dashes

  // Two-dollar-amount range.
  const range = normalized.match(
    /\$\s?([\d,]+(?:\.\d+)?)\s?([kK])?\s?(?:-|to|and|–)\s?\$?\s?([\d,]+(?:\.\d+)?)\s?([kK])?/
  );
  if (range) {
    const lo = parseAmount(range[1]!, range[2]);
    const hi = parseAmount(range[3]!, range[4]);
    if (lo && hi && hi >= lo) {
      return { baseMinCents: lo * 100, baseMaxCents: hi * 100, disclosed: true };
    }
  }

  return { baseMinCents: null, baseMaxCents: null, disclosed: false };
}

function parseAmount(num: string, suffix: string | undefined): number | null {
  let n = Number(num.replace(/,/g, ""));
  if (!Number.isFinite(n)) return null;
  if (suffix?.toLowerCase() === "k") n *= 1000;
  // Heuristic: a bare "220" almost certainly means 220k for these roles.
  if (n < 1000) n *= 1000;
  return Math.round(n);
}
