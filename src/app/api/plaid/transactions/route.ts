import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncTransactionsForItem } from "@/lib/plaid-sync";
import { apiRateLimiter, enforceRateLimit, getClientIdentifier } from "@/lib/rate-limit";

const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(50).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

/**
 * Returns the authenticated user's recent transactions, optionally
 * filtered by a search term (merchant/description) and category.
 * Read-only: never exposes full account numbers.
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

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    search: searchParams.get("search") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }
  const { search, category, limit } = parsed.data;

  const plaidItems = await prisma.plaidItem.findMany({
    where: { userId: session.user.id, status: "ACTIVE" },
  });

  await Promise.all(
    plaidItems.map((item) =>
      syncTransactionsForItem(item).catch((error) => {
        console.error(`Failed to sync transactions for item ${item.id}`, error);
      })
    )
  );

  const transactions = await prisma.transaction.findMany({
    where: {
      bankAccount: { plaidItem: { userId: session.user.id } },
      ...(category ? { category } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { merchantName: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { date: "desc" },
    take: limit,
    select: {
      id: true,
      name: true,
      merchantName: true,
      amountCents: true,
      isoCurrencyCode: true,
      category: true,
      pending: true,
      date: true,
      bankAccount: { select: { name: true, mask: true } },
    },
  });

  return NextResponse.json({ transactions });
}
