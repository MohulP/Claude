import { prisma } from "@/lib/prisma";
import type { ResumeSignals } from "@/lib/match-score";

/**
 * Local resume profile store (PRD §3.2.B, §6).
 *
 * A single active profile drives the Match Score and Resume Tailor. It is kept
 * entirely in the local cache and is never forwarded to public LLM training.
 */

export const DEFAULT_RESUME = {
  label: "Primary Resume",
  content: `# Staff Product Manager — AI Platforms

Senior/Staff PM with 9+ years building AI and core-platform products. Led
0→1 launches of agentic developer tooling and ML inference platforms serving
billions of requests. Targeting L5/L6 (Tier 1) and L6/L7 (Tier 2) roles in
the Bay Area.

## Core competencies
- AI Orchestration, Agentic Systems, GenAI / LLMs, RAG
- ML Platforms, Distributed Systems, Core Platform, APIs
- Roadmap Strategy, Cross-functional Leadership, 0→1 Product
`,
  // Intentionally does not claim every competency — postings that require
  // skills outside this set (e.g. Distributed Systems, Data/Analytics) score
  // below 100%, which is what drives a meaningful Match Score spread.
  skills: [
    "AI Orchestration",
    "Agentic Systems",
    "GenAI / LLMs",
    "RAG",
    "ML Platforms",
    "Core Platform",
    "APIs",
    "Roadmap Strategy",
    "Cross-functional Leadership",
    "0→1 Product",
  ],
  targetLevels: [5, 6, 7],
  focus: ["AI", "agentic", "platform", "GenAI", "ML", "infrastructure"],
};

export async function getActiveResume() {
  let resume = await prisma.resumeProfile.findFirst({ where: { active: true } });
  if (!resume) {
    resume = await prisma.resumeProfile.create({
      data: {
        label: DEFAULT_RESUME.label,
        content: DEFAULT_RESUME.content,
        skills: JSON.stringify(DEFAULT_RESUME.skills),
        active: true,
      },
    });
  }
  return resume;
}

/** Derive Match-Score signals from the active resume profile. */
export function resumeSignals(resume: { skills: string; content: string }): ResumeSignals {
  let skills: string[] = [];
  try {
    skills = JSON.parse(resume.skills);
  } catch {
    skills = [];
  }
  return {
    skills: skills.length ? skills : DEFAULT_RESUME.skills,
    targetLevels: DEFAULT_RESUME.targetLevels,
    focus: DEFAULT_RESUME.focus,
  };
}
