"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Target, RefreshCw, Loader2 } from "lucide-react";
import { REFRESH_INTERVAL_MS } from "@/lib/constants";
import { formatSyncTime } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FilterSidebar } from "./filter-sidebar";
import { MetricsPanel } from "./metrics-panel";
import { JobCard } from "./job-card";
import type { DashboardFilters, JobsResponse } from "./types";

const DEFAULT_FILTERS: DashboardFilters = {
  recency: "1w",
  tiers: [1, 2],
  minBasePay: 180_000,
  highCompOnly: false,
  remoteOnly: false,
};

function toQuery(f: DashboardFilters): string {
  return new URLSearchParams({
    recency: f.recency,
    tiers: f.tiers.join(","),
    minBasePay: String(f.minBasePay),
    highCompOnly: String(f.highCompOnly),
    remoteOnly: String(f.remoteOnly),
  }).toString();
}

export function Dashboard() {
  const [filters, setFilters] = useState<DashboardFilters>(DEFAULT_FILTERS);
  const [data, setData] = useState<JobsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const load = useCallback(async (f: DashboardFilters) => {
    const res = await fetch(`/api/jobs?${toQuery(f)}`, { cache: "no-store" });
    if (res.ok) setData(await res.json());
  }, []);

  // Re-query the local cache whenever filters change.
  useEffect(() => {
    setLoading(true);
    load(filters).finally(() => setLoading(false));
  }, [filters, load]);

  // Auto-Refresh Loop (PRD §5.2): non-blocking 6-hour poll of the cache.
  useEffect(() => {
    const id = setInterval(() => {
      load(filtersRef.current);
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [load]);

  // Manual "pulse now" — triggers an ingestion run, then re-reads the cache.
  const refreshNow = async () => {
    setSyncing(true);
    try {
      await fetch("/api/cron/refresh", { method: "POST" });
      await load(filtersRef.current);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-accent" />
            <span className="font-semibold">ApexTrack</span>
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {"// Executive PM Engine"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Last Sync: {formatSyncTime(data?.lastSync)}
            </span>
            <Button variant="outline" size="sm" onClick={refreshNow} disabled={syncing}>
              {syncing ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              )}
              Pulse
            </Button>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:flex-row">
        <FilterSidebar filters={filters} onChange={setFilters} />

        <main className="min-w-0 flex-1 space-y-5">
          <MetricsPanel metrics={data?.metrics ?? { total: 0, tier1: 0, tier2: 0 }} />

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Active Pipeline View
            </h2>
            {data && (
              <span className="text-xs text-muted-foreground">
                {data.jobs.length} role{data.jobs.length === 1 ? "" : "s"} matched
              </span>
            )}
          </div>

          {loading ? (
            <LoadingList />
          ) : data && data.jobs.length > 0 ? (
            <div className="space-y-4">
              {data.jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          ) : (
            <EmptyState />
          )}
        </main>
      </div>
    </div>
  );
}

function LoadingList() {
  return (
    <div className="space-y-4">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-44 w-full rounded-xl" />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      <p className="text-sm font-medium">No roles match the current filters.</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Try widening the recency window, lowering Min Base Pay, or enabling both tiers.
      </p>
    </div>
  );
}
