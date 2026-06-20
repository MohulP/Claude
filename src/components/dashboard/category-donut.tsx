"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import { formatCurrencyFromCents } from "@/lib/utils";
import type { CategoryBreakdown } from "@/lib/net-worth";

interface Props {
  categories: CategoryBreakdown[];
  totalUsdCents: number;
}

export function CategoryDonut({ categories, totalUsdCents }: Props) {
  const assetCats = categories.filter((c) => c.id !== "debt" && c.totalUsdCents > 0);

  if (assetCats.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        Link an account to see your breakdown
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card px-6 py-5">
      <p className="mb-4 text-sm font-medium text-muted-foreground">Asset Breakdown</p>
      <div className="flex items-center gap-6">
        <div className="h-44 w-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={assetCats}
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={80}
                paddingAngle={2}
                dataKey="totalUsdCents"
                strokeWidth={0}
              >
                {assetCats.map((cat) => (
                  <Cell key={cat.id} fill={cat.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [formatCurrencyFromCents(value), ""]}
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 8,
                  border: "1px solid hsl(var(--border))",
                  background: "hsl(var(--card))",
                  color: "hsl(var(--foreground))",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex flex-col gap-2.5 text-sm">
          {assetCats.map((cat) => {
            const pct = totalUsdCents > 0 ? ((cat.totalUsdCents / totalUsdCents) * 100).toFixed(1) : "0";
            return (
              <div key={cat.id} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: cat.color }} />
                <span className="text-foreground">{cat.label}</span>
                <span className="ml-auto pl-4 text-muted-foreground">{pct}%</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
