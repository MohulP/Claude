"use client";

import { Briefcase, Building2, Layers } from "lucide-react";
import { Card } from "@/components/ui/card";

/** Metrics ribbon — top of the main column in the PRD wireframe (§4). */
export function MetricsPanel({
  metrics,
}: {
  metrics: { total: number; tier1: number; tier2: number };
}) {
  const items = [
    { label: "Total Openings", value: metrics.total, icon: Briefcase },
    { label: "Tier 1 (L5/L6)", value: metrics.tier1, icon: Building2 },
    { label: "Tier 2 (L6/L7)", value: metrics.tier2, icon: Layers },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {items.map((item) => (
        <Card key={item.label} className="flex items-center gap-3 p-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/10 text-accent">
            <item.icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-2xl font-semibold leading-none tabular-nums">{item.value}</div>
            <div className="truncate text-xs text-muted-foreground">{item.label}</div>
          </div>
        </Card>
      ))}
    </div>
  );
}
