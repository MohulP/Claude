"use client";

import { Filter } from "lucide-react";
import { RECENCY_BUCKETS, MIN_BASE_PAY_OPTIONS } from "@/lib/constants";
import { TIER_CONFIG } from "@/lib/tiers";
import type { DashboardFilters } from "./types";
import { cn } from "@/lib/utils";

/** Sidebar filter controls — the left column of the PRD wireframe (§4). */
export function FilterSidebar({
  filters,
  onChange,
}: {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
}) {
  const set = <K extends keyof DashboardFilters>(key: K, value: DashboardFilters[K]) =>
    onChange({ ...filters, [key]: value });

  const toggleTier = (tier: number) => {
    const has = filters.tiers.includes(tier);
    const next = has ? filters.tiers.filter((t) => t !== tier) : [...filters.tiers, tier];
    set("tiers", next.sort());
  };

  return (
    <aside className="flex w-full shrink-0 flex-col gap-6 lg:w-64">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Filter className="h-4 w-4 text-accent" />
        Filters
      </div>

      {/* Date / recency bucket */}
      <Field label="Date Filter">
        <select
          value={filters.recency}
          onChange={(e) => set("recency", e.target.value as DashboardFilters["recency"])}
          className="h-10 w-full rounded-lg border border-border bg-transparent px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {RECENCY_BUCKETS.map((b) => (
            <option key={b.id} value={b.id} className="bg-background">
              {b.label}
            </option>
          ))}
        </select>
      </Field>

      {/* Company tiers */}
      <Field label="Company Tiers">
        <div className="flex flex-col gap-2">
          {([1, 2] as const).map((tier) => (
            <Check
              key={tier}
              checked={filters.tiers.includes(tier)}
              onChange={() => toggleTier(tier)}
              label={TIER_CONFIG[tier].label}
            />
          ))}
        </div>
      </Field>

      {/* Minimum base pay */}
      <Field label="Min Base Pay">
        <select
          value={filters.minBasePay}
          onChange={(e) => set("minBasePay", Number(e.target.value))}
          className="h-10 w-full rounded-lg border border-border bg-transparent px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {MIN_BASE_PAY_OPTIONS.map((amount) => (
            <option key={amount} value={amount} className="bg-background">
              {amount === 0 ? "Any" : `$${(amount / 1000).toFixed(0)}k`}
            </option>
          ))}
        </select>
      </Field>

      {/* Advanced */}
      <Field label="Advanced Features">
        <div className="flex flex-col gap-2">
          <Check
            checked={filters.highCompOnly}
            onChange={() => set("highCompOnly", !filters.highCompOnly)}
            label="High Comp Only"
          />
          <Check
            checked={filters.remoteOnly}
            onChange={() => set("remoteOnly", !filters.remoteOnly)}
            label="Remote Allowed"
          />
        </div>
      </Field>
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

function Check({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        onClick={onChange}
        className={cn(
          "flex h-4 w-4 items-center justify-center rounded border transition-colors",
          checked ? "border-accent bg-accent text-accent-foreground" : "border-border bg-transparent"
        )}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2}>
            <path d="M2.5 6.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      <span className="select-none">{label}</span>
    </label>
  );
}
