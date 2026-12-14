"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, UserRound } from "lucide-react";
import { BottomNav, isNavItemActive, navItems } from "@/components/PremiumUI";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <main className="min-h-screen bg-fit-bg text-fit-text">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col bg-fit-surface/85 shadow-soft dark:bg-fit-darkSurface/90">
        <header className="sticky top-0 z-30 border-b border-fit-border bg-fit-surface/92 px-4 py-3 backdrop-blur-md dark:bg-fit-darkSurface/92 sm:px-6 sm:py-3.5">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
            <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-fit-primary to-fit-secondary text-white shadow-sm">
                <Activity size={20} />
              </span>
              <span className="text-xl font-black tracking-tight text-fit-text dark:text-white">FitGoal</span>
            </Link>

            <nav aria-label="Main navigation" className="hidden items-center gap-1 rounded-2xl bg-fit-muted/90 p-1 dark:bg-white/5 md:flex">
              {navItems.map((item) => {
                const active = isNavItemActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all active:scale-95 ${
                      active
                        ? "bg-fit-text text-white shadow-sm dark:bg-white dark:text-fit-bg"
                        : "text-fit-mutedText hover:text-fit-text dark:text-white/65 dark:hover:text-white"
                    }`}
                  >
                    <Icon size={15} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <Link
              href="/account"
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl transition-transform active:scale-95 ${
                pathname === "/account"
                  ? "bg-fit-primary text-white shadow-sm"
                  : "bg-fit-muted text-fit-text dark:bg-white/10 dark:text-white"
              }`}
              aria-label="Account"
            >
              <UserRound size={18} />
            </Link>
          </div>
        </header>
        <div className="min-w-0 flex-1 pb-24 md:pb-8">{children}</div>
        <BottomNav />
      </div>
    </main>
  );
}
