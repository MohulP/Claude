import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { generateUserInsights } from "@/lib/insights";
import { apiRateLimiter, enforceRateLimit, getClientIdentifier } from "@/lib/rate-limit";

/**
 * Returns the current anomaly/insight summary for the dashboard's
 * metrics ribbon. Read-only — runs the same heuristics as the daily
 * email agent but does not send any notifications.
 */
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(
    apiRateLimiter,
    getClientIdentifier(request, session.user.id)
  );
  if (rateLimitResponse) return rateLimitResponse;

  const insights = await generateUserInsights(session.user.id);
  return NextResponse.json(insights);
}
