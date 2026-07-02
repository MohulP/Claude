import { Tier, isLevelInTarget } from "@/lib/tiers";

/**
 * Level-Sync Cross-Mapping Engine (PRD §3.2.A).
 *
 * Companies use wildly different internal title conventions. This module
 * standardizes an arbitrary incoming title onto a single universal IC ladder,
 * then re-projects it back to a company-facing level label and validates it
 * against the company's tier targets before the posting reaches the dashboard.
 *
 * Universal ladder (PM track):
 *   L5 → Senior              (first leadership-IC rung)
 *   L6 → Staff               (org-level scope)
 *   L7 → Principal / Group   (multi-org scope)
 */

export interface LevelMapping {
  universalLevel: number; // 5..7
  level: string; // company-facing label, e.g. "L6"
  normalizedTitle: string; // canonical title, e.g. "Staff Product Manager"
  confidence: number; // 0..1
  inTarget: boolean; // passes the tier's level gate
}

interface Rule {
  level: number;
  canonical: string;
  // Keywords that, when present, indicate this rung. Ordered most→least senior
  // so the first match wins.
  keywords: RegExp;
}

const RULES: Rule[] = [
  {
    level: 7,
    canonical: "Principal Product Manager",
    keywords:
      /\b(principal|distinguished|group product manager|gpm|director of product|head of product|product lead, [a-z]+ org)\b/i,
  },
  {
    level: 6,
    canonical: "Staff Product Manager",
    keywords: /\b(staff|lead product manager|product lead|l6)\b/i,
  },
  {
    level: 5,
    canonical: "Senior Product Manager",
    keywords: /\b(senior|sr\.?|l5)\b/i,
  },
];

/** Pull a focus area out of a title, e.g. "Staff PM, Agentic Platforms". */
function extractFocus(title: string): string | null {
  const m =
    title.match(/[-,–]\s*([A-Z][\w &/+]+?)(?:\s*[-,–(]|$)/) ??
    title.match(/\bfor\s+([A-Z][\w &/+]+)/);
  const focus = m?.[1]?.trim();
  if (!focus) return null;
  // Drop generic trailing words.
  return focus.replace(/\b(team|group|org|division)\b/i, "").trim() || null;
}

/**
 * Map an arbitrary posting title to the universal ladder for the given tier.
 *
 * Defaults to L5 ("Senior") when no seniority keyword is present, since a bare
 * "Product Manager" at a tracked Tier-1/2 company is, by convention, a senior IC
 * role — but with reduced confidence so callers can treat it cautiously.
 */
export function mapLevel(title: string, tier: Tier): LevelMapping {
  const matched = RULES.find((r) => r.keywords.test(title));

  const level = matched?.level ?? 5;
  const canonical = matched?.canonical ?? "Senior Product Manager";
  const confidence = matched ? 0.92 : 0.55;

  const focus = extractFocus(title);
  const normalizedTitle = focus ? `${canonical} — ${focus}` : canonical;

  return {
    universalLevel: level,
    level: `L${level}`,
    normalizedTitle,
    confidence,
    inTarget: isLevelInTarget(tier, level),
  };
}
