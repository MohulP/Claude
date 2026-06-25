import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { identifyNetwork } from "@/lib/network";

export const dynamic = "force-dynamic";

/**
 * GET /api/jobs/[id]/network — Micro-Networking & Backchannel Identifier
 * (PRD §3.2.C). Suggests org surfaces likely to hold 1st/2nd-degree contacts.
 */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const job = await prisma.jobPosting.findUnique({ where: { id: params.id } });
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const result = identifyNetwork({
    company: job.company,
    level: job.level,
    skills: safeParse(job.skills),
  });

  return NextResponse.json(result);
}

function safeParse(s: string): string[] {
  try {
    return JSON.parse(s);
  } catch {
    return [];
  }
}
