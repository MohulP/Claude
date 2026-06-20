"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { formatCurrencyFromCents } from "@/lib/utils";
import type { CategoryBreakdown, AccountRow } from "@/lib/net-worth";

interface Props {
  category: CategoryBreakdown;
  defaultOpen?: boolean;
}

export function CategoryPanel({ category, defaultOpen = true }: Props) {
  const [open, setOpen] = useState(defaultOpen);

  if (category.accounts.length === 0) return null;

  return (
    <section id={category.id} className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-muted/40"
      >
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ background: category.color }}
        />
        <span className="flex-1 text-sm font-semibold text-foreground">{category.label}</span>
        <span className="text-sm font-semibold text-foreground">
          {category.isLiability ? "−" : ""}{formatCurrencyFromCents(category.totalUsdCents)}
        </span>
        <ChevronDown
          className="h-4 w-4 text-muted-foreground transition-transform"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        />
      </button>

      {/* Account rows */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="border-t border-border">
              {category.accounts.map((account, i) => (
                <AccountRow
                  key={account.id}
                  account={account}
                  last={i === category.accounts.length - 1}
                  dotColor={category.color}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function AccountRow({
  account,
  last,
  dotColor,
}: {
  account: AccountRow;
  last: boolean;
  dotColor: string;
}) {
  const subtypeLabel = account.subtype
    ? account.subtype.replace(/_/g, " ")
    : account.type;

  return (
    <div
      className={`flex items-center gap-4 px-5 py-3.5 ${!last ? "border-b border-border/60" : ""}`}
    >
      {/* Institution initial */}
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
        style={{ background: dotColor + "cc" }}
      >
        {(account.institutionName ?? account.name).charAt(0).toUpperCase()}
      </div>

      {/* Name + institution */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{account.name}</p>
        <p className="text-xs text-muted-foreground">
          {account.institutionName ?? ""}
          {account.mask ? ` ·· ${account.mask}` : ""}
          {subtypeLabel ? (
            <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] capitalize">
              {subtypeLabel}
            </span>
          ) : null}
        </p>
      </div>

      {/* Balance */}
      <div className="text-right">
        <p className="text-sm font-semibold text-foreground">
          {account.isLiability ? "−" : ""}
          {formatCurrencyFromCents(account.currentBalanceCents)}
        </p>
      </div>
    </div>
  );
}

export function CategoryPanelSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-3 px-5 py-4">
        <div className="h-2.5 w-2.5 rounded-full bg-muted" />
        <div className="h-4 flex-1 rounded bg-muted" />
        <div className="h-4 w-20 rounded bg-muted" />
      </div>
      <div className="border-t border-border px-5 py-3 space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="h-8 w-8 rounded-lg bg-muted" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-32 rounded bg-muted" />
              <div className="h-3 w-20 rounded bg-muted" />
            </div>
            <div className="h-4 w-16 rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
