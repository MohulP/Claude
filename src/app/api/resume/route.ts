import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveResume } from "@/lib/resume";
import { recomputeMatchScores } from "@/lib/ingest";

export const dynamic = "force-dynamic";

/** GET /api/resume — the active local resume profile (PRD §3.2.B, §6). */
export async function GET() {
  const resume = await getActiveResume();
  return NextResponse.json({
    id: resume.id,
    label: resume.label,
    content: resume.content,
    skills: safeParse(resume.skills),
  });
}

const updateSchema = z.object({
  label: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
  skills: z.array(z.string()).optional(),
});

/**
 * PUT /api/resume — update the local profile and recompute all Match Scores.
 * Resume data stays local and is never sent to public LLM training (PRD §6).
 */
export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const resume = await getActiveResume();
  await prisma.resumeProfile.update({
    where: { id: resume.id },
    data: {
      ...(parsed.data.label !== undefined ? { label: parsed.data.label } : {}),
      ...(parsed.data.content !== undefined ? { content: parsed.data.content } : {}),
      ...(parsed.data.skills !== undefined ? { skills: JSON.stringify(parsed.data.skills) } : {}),
    },
  });

  const recomputed = await recomputeMatchScores();
  return NextResponse.json({ ok: true, recomputed });
}

function safeParse(s: string): string[] {
  try {
    return JSON.parse(s);
  } catch {
    return [];
  }
}
