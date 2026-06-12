"use client";

import { useEffect, useMemo, useState } from "react";

import { MetricsRibbon } from "@/components/dashboard/metrics-ribbon";
import { BalanceChart, type BalancePoint } from "@/components/dashboard/balance-chart";
import { TransactionsTable } from "@/components/dashboard/transactions-table";
import { ConnectBankButton } from "@/components/dashboard/connect-bank-button";
import { MetricsRibbonSkeleton, ChartSkeleton } from "@/components/dashboard/skeletons";

interface Account {
  id: string;
  currentBalanceCents: number | null;
}

interface TransactionForChart {
  amountCents: number;
  date: string;
}

interface InsightsSummary {
  totalBalanceCents: number;
  monthlySpentCents: number;
  alerts: { type: string; title: string; description: string }[];
}

export default function DashboardOverviewPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [transactions, setTransactions] = useState<TransactionForChart[] | null>(null);
  const [insights, setInsights] = useState<InsightsSummary | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [accountsRes, transactionsRes, insightsRes] = await Promise.all([
        fetch("/api/plaid/accounts"),
        fetch("/api/plaid/transactions?limit=200"),
        fetch("/api/insights/summary"),
      ]);

      if (cancelled) return;

      if (accountsRes.ok) {
        const data = await accountsRes.json();
        setAccounts(data.accounts);
      }
      if (transactionsRes.ok) {
        const data = await transactionsRes.json();
        setTransactions(data.transactions);
      }
      if (insightsRes.ok) {
        const data = await insightsRes.json();
        setInsights(data);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const totalBalanceCents = useMemo(() => {
    if (!accounts) return 0;
    return accounts.reduce((sum, a) => sum + (a.currentBalanceCents ?? 0), 0);
  }, [accounts]);

  const balanceHistory = useMemo<BalancePoint[]>(() => {
    if (!transactions) return [];

    const days = 30;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const points: BalancePoint[] = [];
    for (let i = days; i >= 0; i--) {
      const day = new Date(today);
      day.setDate(day.getDate() - i);

      // Sum of transactions strictly after this day (i.e. that happened
      // between this day and today), used to reconstruct the historical
      // balance from the current balance.
      const netChangeSince = transactions
        .filter((t) => new Date(t.date) > day)
        .reduce((sum, t) => sum + t.amountCents, 0);

      points.push({
        date: day.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        balanceCents: totalBalanceCents + netChangeSince,
      });
    }
    return points;
  }, [transactions, totalBalanceCents]);

  const isLoading = accounts === null || transactions === null || insights === null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Overview</h2>
          <p className="text-sm text-muted-foreground">A read-only summary of your linked accounts.</p>
        </div>
        <ConnectBankButton onSuccess={() => setRefreshKey((k) => k + 1)} />
      </div>

      {isLoading ? (
        <>
          <MetricsRibbonSkeleton />
          <ChartSkeleton />
        </>
      ) : (
        <>
          <MetricsRibbon
            totalBalanceCents={insights.totalBalanceCents}
            monthlySpentCents={insights.monthlySpentCents}
            alertCount={insights.alerts.length}
          />
          <BalanceChart data={balanceHistory} />
        </>
      )}

      <TransactionsTable />
    </div>
  );
}
