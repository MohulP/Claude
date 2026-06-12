"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrencyFromCents, formatDate } from "@/lib/utils";

export interface TransactionRow {
  id: string;
  name: string;
  merchantName: string | null;
  amountCents: number;
  isoCurrencyCode: string | null;
  category: string | null;
  pending: boolean;
  date: string;
  bankAccount: { name: string; mask: string | null };
}

export function TransactionsTable() {
  const [transactions, setTransactions] = useState<TransactionRow[] | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (category !== "all") params.set("category", category);

        const response = await fetch(`/api/plaid/transactions?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Failed to load transactions");
        const data = await response.json();
        if (!cancelled) setTransactions(data.transactions);
      } catch (err) {
        if (!cancelled && (err as Error).name !== "AbortError") {
          setError("Unable to load transactions.");
        }
      }
    }

    const debounce = setTimeout(load, 250);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(debounce);
    };
  }, [search, category]);

  const categories = useMemo(() => {
    if (!transactions) return [];
    const unique = new Set(transactions.map((t) => t.category).filter(Boolean) as string[]);
    return Array.from(unique).sort();
  }, [transactions]);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
          <CardTitle className="text-foreground">Transactions</CardTitle>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 sm:w-56"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 rounded-lg border border-border bg-transparent px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {!transactions && !error && (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-10 w-full animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          )}
          {transactions && transactions.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No transactions found.</p>
          )}
          {transactions && transactions.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell className="text-muted-foreground">{formatDate(transaction.date)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">
                          {transaction.merchantName ?? transaction.name}
                        </span>
                        {transaction.pending && (
                          <Badge variant="outline">Pending</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {transaction.bankAccount.name}
                      {transaction.bankAccount.mask ? ` ••${transaction.bankAccount.mask}` : ""}
                    </TableCell>
                    <TableCell>
                      {transaction.category ? <Badge variant="outline">{transaction.category}</Badge> : "—"}
                    </TableCell>
                    <TableCell
                      className={`text-right font-medium ${
                        transaction.amountCents > 0 ? "text-foreground" : "text-accent"
                      }`}
                    >
                      {transaction.amountCents > 0 ? "-" : "+"}
                      {formatCurrencyFromCents(Math.abs(transaction.amountCents))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}
