import { TransactionsTable } from "@/components/dashboard/transactions-table";

export default function TransactionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Transactions</h2>
        <p className="text-sm text-muted-foreground">Search and filter your recent activity.</p>
      </div>
      <TransactionsTable />
    </div>
  );
}
