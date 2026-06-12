import { prisma } from "@/lib/prisma";
import { maskAccountNumber } from "@/lib/encryption";

export interface InsightAlert {
  type: "low_balance" | "high_spending" | "subscription_renewal" | "large_transaction";
  title: string;
  description: string;
}

export interface UserInsights {
  totalBalanceCents: number;
  monthlySpentCents: number;
  alerts: InsightAlert[];
}

const LOW_BALANCE_THRESHOLD_CENTS = 10000; // $100
const HIGH_SPENDING_MULTIPLIER = 1.5; // 50% above the trailing average
const LARGE_TRANSACTION_THRESHOLD_CENTS = 50000; // $500

/**
 * Analyzes a user's cached account and transaction data to produce a
 * read-only insights summary: total balance, monthly spend, and a list
 * of anomaly alerts (low balances, unusual spending, recurring
 * subscription renewals, and unusually large transactions).
 *
 * This is intentionally a deterministic, explainable heuristic engine
 * (no third-party LLM calls), so it can run safely on a daily cron
 * without external dependencies or unbounded cost.
 */
export async function generateUserInsights(userId: string): Promise<UserInsights> {
  const accounts = await prisma.bankAccount.findMany({
    where: { plaidItem: { userId } },
  });

  const totalBalanceCents = accounts.reduce(
    (sum, account) => sum + (account.currentBalanceCents ?? 0),
    0
  );

  const now = new Date();
  const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const recentTransactions = await prisma.transaction.findMany({
    where: {
      bankAccount: { plaidItem: { userId } },
      date: { gte: startOfLastMonth },
      pending: false,
    },
    include: { bankAccount: true },
    orderBy: { date: "desc" },
  });

  const spendThisMonth = sumSpending(recentTransactions, startOfThisMonth, now);
  const spendLastMonth = sumSpending(recentTransactions, startOfLastMonth, startOfThisMonth);

  const alerts: InsightAlert[] = [];

  // 1. Low balance alerts
  for (const account of accounts) {
    if (
      account.currentBalanceCents !== null &&
      account.currentBalanceCents < LOW_BALANCE_THRESHOLD_CENTS &&
      (account.type === "depository")
    ) {
      alerts.push({
        type: "low_balance",
        title: "Low balance warning",
        description: `Your ${account.name} (${maskAccountNumber(account.mask)}) balance is ${formatCurrency(
          account.currentBalanceCents
        )}, below your $${(LOW_BALANCE_THRESHOLD_CENTS / 100).toFixed(0)} threshold.`,
      });
    }
  }

  // 2. High overall spending vs. last month's trailing average
  if (spendLastMonth > 0 && spendThisMonth > spendLastMonth * HIGH_SPENDING_MULTIPLIER) {
    alerts.push({
      type: "high_spending",
      title: "Spending is trending higher",
      description: `You've spent ${formatCurrency(spendThisMonth)} so far this month, more than ${(
        HIGH_SPENDING_MULTIPLIER * 100
      ).toFixed(0)}% of last month's pace (${formatCurrency(spendLastMonth)}).`,
    });
  }

  // 3. Likely subscription renewals: recurring merchant name with similar amount, seen 2+ times
  const subscriptionCandidates = findRecurringMerchants(recentTransactions);
  for (const candidate of subscriptionCandidates) {
    alerts.push({
      type: "subscription_renewal",
      title: "Subscription renewal detected",
      description: `${candidate.merchant} charged ${formatCurrency(candidate.amountCents)} again — looks like a recurring subscription.`,
    });
  }

  // 4. Large individual transactions
  for (const transaction of recentTransactions) {
    if (transaction.date < startOfThisMonth) continue;
    if (transaction.amountCents >= LARGE_TRANSACTION_THRESHOLD_CENTS) {
      alerts.push({
        type: "large_transaction",
        title: "Large transaction detected",
        description: `A transaction of ${formatCurrency(transaction.amountCents)} at "${
          transaction.merchantName ?? transaction.name
        }" was posted to ${transaction.bankAccount.name} (${maskAccountNumber(transaction.bankAccount.mask)}).`,
      });
    }
  }

  return {
    totalBalanceCents,
    monthlySpentCents: spendThisMonth,
    alerts,
  };
}

function sumSpending(
  transactions: { amountCents: number; date: Date }[],
  start: Date,
  end: Date
): number {
  return transactions
    .filter((t) => t.date >= start && t.date < end && t.amountCents > 0)
    .reduce((sum, t) => sum + t.amountCents, 0);
}

interface RecurringCandidate {
  merchant: string;
  amountCents: number;
}

function findRecurringMerchants(
  transactions: { merchantName: string | null; name: string; amountCents: number; date: Date }[]
): RecurringCandidate[] {
  const groups = new Map<string, { amountCents: number; dates: Date[] }>();

  for (const t of transactions) {
    if (t.amountCents <= 0) continue;
    const merchant = (t.merchantName ?? t.name).trim().toLowerCase();
    // Bucket the amount to the nearest dollar to tolerate minor fluctuations.
    const bucketedAmount = Math.round(t.amountCents / 100) * 100;
    const key = `${merchant}::${bucketedAmount}`;

    const existing = groups.get(key);
    if (existing) {
      existing.dates.push(t.date);
    } else {
      groups.set(key, { amountCents: t.amountCents, dates: [t.date] });
    }
  }

  const candidates: RecurringCandidate[] = [];
  for (const [key, value] of groups.entries()) {
    if (value.dates.length >= 2) {
      const merchant = key.split("::")[0]!;
      candidates.push({
        merchant: titleCase(merchant),
        amountCents: value.amountCents,
      });
    }
  }

  return candidates;
}

function titleCase(value: string): string {
  return value
    .split(" ")
    .map((word) => (word.length > 0 ? word[0]!.toUpperCase() + word.slice(1) : word))
    .join(" ");
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}
