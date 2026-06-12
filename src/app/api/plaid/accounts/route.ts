import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncAccountsForItem } from "@/lib/plaid-sync";
import { apiRateLimiter, enforceRateLimit, getClientIdentifier } from "@/lib/rate-limit";

/**
 * Returns the authenticated user's bank accounts and balances.
 * Read-only: no account or routing numbers are ever exposed, only
 * masked account identifiers (e.g. "****1234").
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

  const plaidItems = await prisma.plaidItem.findMany({
    where: { userId: session.user.id, status: "ACTIVE" },
  });

  // Refresh balances from Plaid before returning (best-effort; fall back to cache on error).
  await Promise.all(
    plaidItems.map((item) =>
      syncAccountsForItem(item).catch((error) => {
        console.error(`Failed to sync accounts for item ${item.id}`, error);
      })
    )
  );

  const accounts = await prisma.bankAccount.findMany({
    where: { plaidItem: { userId: session.user.id } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      officialName: true,
      mask: true,
      type: true,
      subtype: true,
      currentBalanceCents: true,
      availableBalanceCents: true,
      isoCurrencyCode: true,
      updatedAt: true,
      plaidItem: { select: { institutionName: true } },
    },
  });

  return NextResponse.json({ accounts });
}
