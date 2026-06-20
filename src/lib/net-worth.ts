import { prisma } from "@/lib/prisma";
import { classifyAccount, isLiability, CATEGORIES, type NetWorthCategory } from "@/lib/account-categories";
import { syncAccountsForItem } from "@/lib/plaid-sync";

export interface AccountRow {
  id: string;
  name: string;
  institutionName: string | null;
  mask: string | null;
  type: string;
  subtype: string | null;
  category: NetWorthCategory;
  currentBalanceCents: number;
  isLiability: boolean;
}

export interface CategoryBreakdown {
  id: NetWorthCategory;
  label: string;
  color: string;
  totalUsdCents: number;
  isLiability: boolean;
  accounts: AccountRow[];
}

export interface NetWorthSnapshot {
  /** Sum of all asset categories in USD cents */
  assetsUsdCents: number;
  /** Sum of all liability balances in USD cents (positive number) */
  liabilitiesUsdCents: number;
  /** Net = assets − liabilities */
  netUsdCents: number;
  categories: CategoryBreakdown[];
  asOf: string;
}

/**
 * Builds a full net worth snapshot for a user from their linked Plaid accounts.
 * Optionally refreshes balances from Plaid before computing (pass refresh=true
 * on explicit user action; omit for background reads to avoid Plaid rate limits).
 */
export async function buildNetWorthSnapshot(
  userId: string,
  opts: { refresh?: boolean } = {},
): Promise<NetWorthSnapshot> {
  if (opts.refresh) {
    const items = await prisma.plaidItem.findMany({
      where: { userId, status: "ACTIVE" },
    });
    await Promise.allSettled(items.map((item) => syncAccountsForItem(item)));
  }

  const accounts = await prisma.bankAccount.findMany({
    where: { plaidItem: { userId } },
    select: {
      id: true,
      name: true,
      type: true,
      subtype: true,
      mask: true,
      currentBalanceCents: true,
      plaidItem: { select: { institutionName: true } },
    },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });

  // Build category buckets
  const buckets = new Map<NetWorthCategory, AccountRow[]>(
    CATEGORIES.map((c) => [c.id, []]),
  );

  for (const acct of accounts) {
    const category = classifyAccount(acct.type, acct.subtype);
    const balance = acct.currentBalanceCents ?? 0;
    buckets.get(category)!.push({
      id: acct.id,
      name: acct.name,
      institutionName: acct.plaidItem.institutionName,
      mask: acct.mask,
      type: acct.type,
      subtype: acct.subtype,
      category,
      currentBalanceCents: Math.abs(balance),
      isLiability: isLiability(category),
    });
  }

  let assetsUsdCents = 0;
  let liabilitiesUsdCents = 0;

  const categories: CategoryBreakdown[] = CATEGORIES.map((meta) => {
    const rows = buckets.get(meta.id)!;
    const total = rows.reduce((s, a) => s + a.currentBalanceCents, 0);

    if (meta.id === "debt") {
      liabilitiesUsdCents += total;
    } else {
      assetsUsdCents += total;
    }

    return {
      id: meta.id,
      label: meta.label,
      color: meta.color,
      totalUsdCents: total,
      isLiability: meta.id === "debt",
      accounts: rows,
    };
  });

  return {
    assetsUsdCents,
    liabilitiesUsdCents,
    netUsdCents: assetsUsdCents - liabilitiesUsdCents,
    categories,
    asOf: new Date().toISOString(),
  };
}
