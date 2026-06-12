"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Landmark } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ConnectBankButton } from "@/components/dashboard/connect-bank-button";
import { formatCurrencyFromCents } from "@/lib/utils";

interface Account {
  id: string;
  name: string;
  officialName: string | null;
  mask: string | null;
  type: string;
  subtype: string | null;
  currentBalanceCents: number | null;
  availableBalanceCents: number | null;
  plaidItem: { institutionName: string | null };
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/plaid/accounts")
      .then((res) => res.json())
      .then((data) => !cancelled && setAccounts(data.accounts))
      .catch(() => !cancelled && setAccounts([]));
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Accounts</h2>
          <p className="text-sm text-muted-foreground">Linked accounts and current balances.</p>
        </div>
        <ConnectBankButton onSuccess={() => setRefreshKey((k) => k + 1)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {accounts === null &&
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="h-32 animate-pulse" />
            </Card>
          ))}

        {accounts?.length === 0 && (
          <Card className="sm:col-span-2 lg:col-span-3">
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <Landmark className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No accounts linked yet. Connect a bank to get started.</p>
            </CardContent>
          </Card>
        )}

        {accounts?.map((account, index) => (
          <motion.div
            key={account.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
          >
            <Card>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="text-foreground">{account.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {account.plaidItem.institutionName} {account.mask ? `•• ${account.mask}` : ""}
                  </p>
                </div>
                <Badge variant="outline">{account.subtype ?? account.type}</Badge>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-foreground">
                  {formatCurrencyFromCents(account.currentBalanceCents)}
                </p>
                {account.availableBalanceCents !== null && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatCurrencyFromCents(account.availableBalanceCents)} available
                  </p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
