import { NextRequest, NextResponse } from "next/server";
import { env } from "@/env";
import { runIngestion } from "@/lib/ingest";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Automated Data Pulse endpoint (PRD §3.1, §5.1).
 *
 * Invoked by a system cron every 6 hours (e.g. `0 *\/6 * * *`). When
 * `CRON_SECRET` is set, callers must present it via `Authorization: Bearer` or
 * `?secret=`. Idempotent: safe to retry.
 */
async function handle(req: NextRequest) {
  if (env.CRON_SECRET) {
    const auth = req.headers.get("authorization");
    const bearer = auth?.startsWith("Bearer ") ? auth.slice(7) : null;
    const provided = bearer ?? req.nextUrl.searchParams.get("secret");
    if (provided !== env.CRON_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await runIngestion();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[apextrack] ingestion failed:", err);
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
