import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { Sidebar } from "@/components/dashboard/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex-1 min-w-0">
        <header className="flex h-14 items-center justify-between border-b border-border bg-card/60 px-6 backdrop-blur">
          <p className="text-xs text-muted-foreground">
            All balances refreshed from your linked institutions
          </p>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{session.user?.email}</span>
            <div
              className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ background: "hsl(var(--brand))" }}
            >
              {(session.user?.email ?? "?").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-6 pt-6">{children}</main>
      </div>
    </div>
  );
}
