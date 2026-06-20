"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { LayoutDashboard, Receipt, Bell, Settings, LogOut } from "lucide-react";

import { cn } from "@/lib/utils";
import { CATEGORIES } from "@/lib/account-categories";

const BOTTOM_NAV = [
  { href: "/dashboard/transactions", label: "Transactions", icon: Receipt },
  { href: "/dashboard/insights",     label: "Insights",     icon: Bell },
  { href: "/dashboard/settings",     label: "Settings",     icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="hidden md:flex w-[244px] shrink-0 flex-col sticky top-0 h-screen"
      style={{ background: "hsl(var(--brand))", borderRight: "1px solid hsl(var(--brand-line))" }}
    >
      <div className="flex items-center gap-2.5 px-5 pt-6 pb-5">
        <div
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
          style={{ background: "hsl(var(--brand-gold))" }}
        >
          <div className="h-3 w-3 rounded-full border-[2.5px] border-white" />
        </div>
        <span className="text-base font-semibold" style={{ color: "hsl(var(--brand-text))" }}>
          Net Worth
        </span>
      </div>

      <div className="px-3 mb-1">
        <SidebarLink
          href="/dashboard"
          label="Overview"
          icon={<LayoutDashboard className="h-4 w-4" />}
          active={pathname === "/dashboard"}
        />
      </div>

      <div className="mx-5 my-2" style={{ borderTop: "1px solid hsl(var(--brand-line))" }} />
      <p
        className="px-5 pb-1 text-[10px] font-semibold uppercase tracking-widest"
        style={{ color: "hsl(var(--brand-text) / 0.45)" }}
      >
        Categories
      </p>

      <nav className="flex-1 space-y-0.5 px-3 overflow-y-auto scrollbar-thin">
        {CATEGORIES.map((cat) => (
          <SidebarLink
            key={cat.id}
            href={`/dashboard#${cat.id}`}
            label={cat.label}
            dot={cat.color}
            active={false}
          />
        ))}

        <div className="mx-2 my-3" style={{ borderTop: "1px solid hsl(var(--brand-line))" }} />

        {BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <SidebarLink
              key={item.href}
              href={item.href}
              label={item.label}
              icon={<Icon className="h-4 w-4" />}
              active={pathname.startsWith(item.href)}
            />
          );
        })}
      </nav>

      <div className="px-3 pb-4 pt-3" style={{ borderTop: "1px solid hsl(var(--brand-line))" }}>
        <div
          className="flex items-center gap-1.5 px-2 pb-2 text-[11px]"
          style={{ color: "hsl(var(--brand-text) / 0.45)" }}
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "hsl(var(--brand-gold))" }} />
          Bank-level encryption · read-only
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors"
          style={{ color: "hsl(var(--brand-text) / 0.6)" }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = "hsl(var(--brand-surface))")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = "transparent")}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

function SidebarLink({
  href,
  label,
  icon,
  dot,
  active,
}: {
  href: string;
  label: string;
  icon?: React.ReactNode;
  dot?: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors")}
      style={{
        color: active ? "hsl(var(--brand-text))" : "hsl(var(--brand-text) / 0.65)",
        background: active ? "hsl(var(--brand-surface))" : "transparent",
      }}
      onMouseEnter={(e) => {
        if (!active) (e.currentTarget as HTMLElement).style.background = "hsl(var(--brand-surface))";
      }}
      onMouseLeave={(e) => {
        if (!active) (e.currentTarget as HTMLElement).style.background = "transparent";
      }}
    >
      {dot && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: dot }} />}
      {icon && <span className="shrink-0 opacity-70">{icon}</span>}
      <span className="flex-1">{label}</span>
    </Link>
  );
}
