import type { ResumeSignals } from "@/lib/match-score";

/**
 * GenAI Custom Resume Tailor (PRD §3.2.B).
 *
 * Produces a targeted, bullet-point alignment strategy for a specific posting.
 * When `ANTHROPIC_API_KEY` is configured this is the seam to call an LLM agent;
 * by default it runs a local, deterministic generator so no resume data leaves
 * the box (PRD §6).
 */

export interface TailorInput {
  jobTitle: string;
  normalizedTitle: string;
  company: string;
  level: string;
  jobSkills: string[];
  matchScore: number;
}

export interface TailoredStrategy {
  headline: string;
  emphasize: string[]; // skills already on the resume to lead with
  bridge: string[]; // job skills missing from the resume to address
  bullets: string[]; // ready-to-paste tailored resume bullets
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function tailorResume(job: TailorInput, resume: ResumeSignals): TailoredStrategy {
  const resumeSkills = new Set(resume.skills.map(norm));

  const emphasize = job.jobSkills.filter((s) => resumeSkills.has(norm(s)));
  const bridge = job.jobSkills.filter((s) => !resumeSkills.has(norm(s)));

  const headline =
    `Position yourself as a ${job.level} ${job.normalizedTitle} candidate at ${job.company}. ` +
    `Your profile aligns at ${job.matchScore}% — lead with ${emphasize.length} direct overlap` +
    `${emphasize.length === 1 ? "" : "s"} and proactively address ${bridge.length} gap` +
    `${bridge.length === 1 ? "" : "s"}.`;

  const bullets: string[] = [];
  if (emphasize[0]) {
    bullets.push(
      `Led ${emphasize[0]} initiatives end-to-end, owning roadmap and cross-functional execution for a ${job.company}-scale ${job.level} mandate.`
    );
  }
  if (emphasize[1]) {
    bullets.push(
      `Drove measurable impact in ${emphasize[1]}, partnering with engineering and design to ship against an ambitious, customer-facing roadmap.`
    );
  }
  if (bridge[0]) {
    bullets.push(
      `Reframe adjacent experience to speak directly to ${bridge[0]}: quantify scope, system complexity, and the leadership surface you owned.`
    );
  }
  bullets.push(
    `Open with a one-line summary that names the target org and the exact charter in the JD ("${job.jobTitle}") to clear ATS and recruiter screens.`
  );

  return { headline, emphasize, bridge, bullets };
}
