"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Landmark } from "lucide-react";

import { NetWorthHero, NetWorthHeroSkeleton } from "@/components/dashboard/net-worth-hero";
import { CategoryDonut } from "@/components/dashboard/category-donut";
import { CategoryPanel, CategoryPanelSkeleton } from "@/components/dashboard/category-panel";
import { ConnectBankButton } from "@/components/dashboard/connect-bank-button";
import type { NetWorthSnapshot } from "@/lib/net-worth";

export default function DashboardOverviewPage() {
  const [snapshot, setSnapshot] = useState<NetWorthSnapshot | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setIsRefreshing(true);
    setError(false);
    try {
      const res = await fetch(`/api/net-worth${refresh ? "?refresh=true" : ""}`);
      if (!res.ok) throw new Error("Failed");
      const data: NetWorthSnapshot = await res.json();
      setSnapshot(data);
    } catch {
      setError(true);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const hasAccounts = snapshot && snapshot.categories.some((c) => c.accounts.length > 0);

  return (
    <div className="space-y-4 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Overview</h2>
          <p className="text-sm text-muted-foreground">
            All balances in USD · read-only
          </p>
        </div>
        <ConnectBankButton onSuccess={() => load(true)} />
      </div>

      {error && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          Failed to load account data. Please refresh or try again later.
        </div>
      )}

      {/* Hero + donut */}
      {snapshot === null ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <NetWorthHeroSkeleton />
          <div className="animate-pulse rounded-2xl border border-border bg-card h-52" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <NetWorthHero
            netUsdCents={snapshot.netUsdCents}
            assetsUsdCents={snapshot.assetsUsdCents}
            liabilitiesUsdCents={snapshot.liabilitiesUsdCents}
            asOf={snapshot.asOf}
            onRefresh={() => load(true)}
            isRefreshing={isRefreshing}
          />
          <CategoryDonut
            categories={snapshot.categories}
            totalUsdCents={snapshot.assetsUsdCents}
          />
        </div>
      )}

      {/* Empty state */}
      {snapshot !== null && !hasAccounts && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card py-14 text-center"
        >
          <Landmark className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">No accounts linked yet</p>
          <p className="text-sm text-muted-foreground">
            Connect your bank, brokerage, or retirement account to get started.
          </p>
        </motion.div>
      )}

      {/* Category panels */}
      {snapshot === null && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <CategoryPanelSkeleton key={i} />)}
        </div>
      )}

      {snapshot !== null && hasAccounts && (
        <div className="space-y-3">
          {snapshot.categories.map((cat, i) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <CategoryPanel
                category={cat}
                defaultOpen={cat.id !== "debt"}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
