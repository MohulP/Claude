import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveResume, resumeSignals } from "@/lib/resume";
import { tailorResume } from "@/lib/resume-tailor";

export const dynamic = "force-dynamic";

/**
 * POST /api/jobs/[id]/tailor — GenAI Custom Resume Tailor (PRD §3.2.B).
 * Returns a targeted bullet-point alignment strategy for this posting.
 */
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const job = await prisma.jobPosting.findUnique({ where: { id: params.id } });
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const resume = await getActiveResume();
  const signals = resumeSignals(resume);

  const strategy = tailorResume(
    {
      jobTitle: job.title,
      normalizedTitle: job.normalizedTitle,
      company: job.company,
      level: job.level,
      jobSkills: safeParse(job.skills),
      matchScore: job.matchScore,
    },
    signals
  );

  return NextResponse.json({ strategy });
}

function safeParse(s: string): string[] {
  try {
    return JSON.parse(s);
  } catch {
    return [];
  }
}
