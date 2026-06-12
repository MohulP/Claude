"use client";

import { useEffect, useState, type ComponentType } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, TrendingUp, RefreshCw, CreditCard, BellOff } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface InsightAlert {
  type: "low_balance" | "high_spending" | "subscription_renewal" | "large_transaction";
  title: string;
  description: string;
}

const ICONS: Record<InsightAlert["type"], ComponentType<{ className?: string }>> = {
  low_balance: AlertTriangle,
  high_spending: TrendingUp,
  subscription_renewal: RefreshCw,
  large_transaction: CreditCard,
};

export default function InsightsPage() {
  const [alerts, setAlerts] = useState<InsightAlert[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/insights/summary")
      .then((res) => res.json())
      .then((data) => !cancelled && setAlerts(data.alerts))
      .catch(() => !cancelled && setAlerts([]));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Insights</h2>
        <p className="text-sm text-muted-foreground">
          Anomalies detected by the daily insights agent — the same checks that power your email summary.
        </p>
      </div>

      <div className="space-y-3">
        {alerts === null &&
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="h-16 animate-pulse" />
            </Card>
          ))}

        {alerts?.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <BellOff className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No alerts right now — everything looks normal.</p>
            </CardContent>
          </Card>
        )}

        {alerts?.map((alert, index) => {
          const Icon = ICONS[alert.type];
          return (
            <motion.div
              key={`${alert.type}-${index}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Card>
                <CardHeader className="flex-row items-center gap-3 space-y-0">
                  <Icon className="h-5 w-5 text-accent" />
                  <CardTitle className="text-foreground">{alert.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{alert.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
