import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { buildNetWorthSnapshot } from "@/lib/net-worth";
import { apiRateLimiter, enforceRateLimit, getClientIdentifier } from "@/lib/rate-limit";

/**
 * Returns the authenticated user's net worth snapshot aggregated across
 * all linked Plaid accounts, classified by category.
 *
 * ?refresh=true  → re-fetch live balances from Plaid before computing.
 *                  Rate-limited; use only on explicit user action.
 */
export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimitResponse = await enforceRateLimit(
    apiRateLimiter,
    getClientIdentifier(request, session.user.id),
  );
  if (rateLimitResponse) return rateLimitResponse;

  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get("refresh") === "true";

  try {
    const snapshot = await buildNetWorthSnapshot(session.user.id, { refresh });
    return NextResponse.json(snapshot);
  } catch (error) {
    console.error("Failed to build net worth snapshot", error);
    return NextResponse.json(
      { error: "Unable to load net worth data. Please try again." },
      { status: 502 },
    );
  }
}
