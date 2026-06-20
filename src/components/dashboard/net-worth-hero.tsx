"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import { formatCurrencyFromCents } from "@/lib/utils";

interface Props {
  netUsdCents: number;
  assetsUsdCents: number;
  liabilitiesUsdCents: number;
  asOf: string;
  onRefresh: () => void;
  isRefreshing: boolean;
}

export function NetWorthHero({
  netUsdCents,
  assetsUsdCents,
  liabilitiesUsdCents,
  asOf,
  onRefresh,
  isRefreshing,
}: Props) {
  const isPositive = netUsdCents >= 0;
  const lastUpdated = new Date(asOf).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="rounded-2xl border border-border bg-card px-6 py-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Total Net Worth</p>
          <motion.p
            key={netUsdCents}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-1 text-4xl font-bold tracking-tight text-foreground"
          >
            {formatCurrencyFromCents(netUsdCents)}
          </motion.p>
          <div className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
            {isPositive ? (
              <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-red-500" />
            )}
            <span>Updated {lastUpdated}</span>
          </div>
        </div>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="mt-4 flex gap-6 border-t border-border pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Total Assets</p>
          <p className="mt-0.5 text-lg font-semibold text-emerald-600">
            {formatCurrencyFromCents(assetsUsdCents)}
          </p>
        </div>
        <div className="w-px bg-border" />
        <div>
          <p className="text-xs text-muted-foreground">Total Liabilities</p>
          <p className="mt-0.5 text-lg font-semibold text-red-500">
            −{formatCurrencyFromCents(liabilitiesUsdCents)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function NetWorthHeroSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card px-6 py-5">
      <div className="animate-pulse space-y-3">
        <div className="h-4 w-28 rounded bg-muted" />
        <div className="h-10 w-48 rounded bg-muted" />
        <div className="h-3 w-36 rounded bg-muted" />
        <div className="mt-4 flex gap-6 border-t border-border pt-4">
          <div className="h-8 w-24 rounded bg-muted" />
          <div className="h-8 w-24 rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}
