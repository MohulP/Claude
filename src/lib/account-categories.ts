/**
 * Maps Plaid account type/subtype pairs to our display categories.
 * Plaid docs: https://plaid.com/docs/api/accounts/#account-type-schema
 */

export type NetWorthCategory = "cash" | "invest" | "retire" | "equity" | "debt";

export interface CategoryMeta {
  id: NetWorthCategory;
  label: string;
  color: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: "cash",   label: "Cash & Savings",  color: "#4FA3A0" },
  { id: "invest", label: "Investments",      color: "#4A86C8" },
  { id: "retire", label: "Retirement",       color: "#5FA45C" },
  { id: "equity", label: "Equity Comp",      color: "#C7A14A" },
  { id: "debt",   label: "Liabilities",      color: "#9AA29D" },
];

const RETIRE_SUBTYPES = new Set([
  "401k", "403b", "457b", "457plan",
  "pension", "profit sharing sharing plan", "profit sharing",
  "retirement", "ira", "roth", "roth 401k", "roth ira",
  "sep ira", "simple ira", "keogh", "non-taxable brokerage account",
  "rdsp", "rrsp", "lira", "lrsp", "rrif", "prif", "resp",
]);

const EQUITY_SUBTYPES = new Set([
  "stock plan", "employee stock option plan", "esop",
]);

export function classifyAccount(
  type: string,
  subtype: string | null,
  manualCategory?: NetWorthCategory | null,
): NetWorthCategory {
  if (manualCategory) return manualCategory;

  const t = type.toLowerCase();
  const sub = (subtype ?? "").toLowerCase();

  if (t === "credit" || t === "loan") return "debt";

  if (t === "investment" || t === "brokerage") {
    if (RETIRE_SUBTYPES.has(sub)) return "retire";
    if (EQUITY_SUBTYPES.has(sub)) return "equity";
    return "invest";
  }

  // depository, other, unknown → cash
  return "cash";
}

export function isLiability(category: NetWorthCategory): boolean {
  return category === "debt";
}
