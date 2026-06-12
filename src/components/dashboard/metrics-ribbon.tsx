"use client";

import { motion } from "framer-motion";
import { Wallet, TrendingDown, BellRing } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrencyFromCents } from "@/lib/utils";

export interface MetricsRibbonProps {
  totalBalanceCents: number;
  monthlySpentCents: number;
  alertCount: number;
}

export function MetricsRibbon({ totalBalanceCents, monthlySpentCents, alertCount }: MetricsRibbonProps) {
  const metrics = [
    {
      label: "Total balance",
      value: formatCurrencyFromCents(totalBalanceCents),
      icon: Wallet,
    },
    {
      label: "Spent this month",
      value: formatCurrencyFromCents(monthlySpentCents),
      icon: TrendingDown,
    },
    {
      label: "Recent alerts",
      value: alertCount.toString(),
      icon: BellRing,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {metrics.map((metric, index) => (
        <motion.div
          key={metric.label}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: index * 0.05 }}
        >
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0 pb-0">
              <CardTitle>{metric.label}</CardTitle>
              <metric.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-foreground">{metric.value}</p>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
