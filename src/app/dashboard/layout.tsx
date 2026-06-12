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
      <div className="flex-1">
        <header className="flex h-16 items-center justify-between border-b border-border px-6">
          <h1 className="text-sm font-medium text-muted-foreground">Dashboard</h1>
          <div className="flex items-center gap-3">
            <span className="text-sm text-foreground">{session.user?.email}</span>
            <div className="h-8 w-8 rounded-full bg-accent/20 text-center text-sm font-semibold leading-8 text-accent">
              {(session.user?.email ?? "?").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
