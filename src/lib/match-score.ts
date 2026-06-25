/**
 * GenAI Match Score (PRD §3.2.B).
 *
 * Scores a posting 0–100 against the active resume profile by blending three
 * signals: skill overlap, title/level relevance, and focus-area alignment.
 * Deterministic and local — the resume vector never leaves the box (PRD §6).
 */

export interface MatchInput {
  jobSkills: string[];
  jobTitle: string;
  normalizedTitle: string;
  universalLevel: number;
}

export interface ResumeSignals {
  skills: string[];
  /** Universal levels the candidate is targeting, e.g. [5, 6]. */
  targetLevels: number[];
  /** Free-text focus keywords pulled from the resume body. */
  focus: string[];
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function computeMatchScore(job: MatchInput, resume: ResumeSignals): number {
  const resumeSkills = new Set(resume.skills.map(norm));
  const jobSkills = job.jobSkills.map(norm);

  // 1) Skill overlap (0..60). Recall against the job's required skills.
  const overlap = jobSkills.filter((s) => resumeSkills.has(s)).length;
  const skillScore = jobSkills.length ? (overlap / jobSkills.length) * 60 : 30;

  // 2) Level relevance (0..25).
  const levelScore = resume.targetLevels.includes(job.universalLevel)
    ? 25
    : resume.targetLevels.some((l) => Math.abs(l - job.universalLevel) === 1)
      ? 14
      : 6;

  // 3) Focus alignment (0..15) — any resume focus keyword present in the title.
  const hay = norm(`${job.jobTitle} ${job.normalizedTitle}`);
  const focusHit = resume.focus.some((f) => hay.includes(norm(f)));
  const focusScore = focusHit ? 15 : 4;

  return Math.max(0, Math.min(100, Math.round(skillScore + levelScore + focusScore)));
}
