"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Headphones, LogOut, Plus } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import type { NavLink } from "@/lib/sanity/types";

export function MarketingHeader({ siteName, navLinks }: { siteName: string; navLinks: NavLink[] }) {
  const pathname = usePathname();
  const { user, loading, logout, sessionError, retrySession } = useAuth();
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
        <Link href="/" aria-label={`${siteName} home`} className="flex shrink-0 items-center gap-2.5 font-semibold tracking-tight">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Headphones size={18} strokeWidth={2.3} />
          </span>
          <span className="text-base tracking-tight">{siteName}</span>
        </Link>
        <nav aria-label="Marketing" className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <Link
                key={`${link.href}-${link.label}`}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`text-sm font-medium transition-colors hover:text-foreground ${active ? "text-foreground" : "text-muted-foreground"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle />
          {loading ? (
            <span aria-label="Loading account" className="h-9 w-20 animate-pulse rounded-lg bg-muted" />
          ) : sessionError ? (
            <button type="button" onClick={() => void retrySession()} className="text-xs text-destructive hover:underline">Session unavailable · Retry</button>
          ) : user ? (
            <>
              <span className="hidden max-w-40 truncate text-xs text-muted-foreground sm:block" data-testid="account-name">{user.profile?.displayName ?? user.email}</span>
              <Link href="/rooms/new" className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90">
                <Plus size={14} /><span className="hidden sm:inline">New room</span>
              </Link>
              <button type="button" aria-label="Sign out" onClick={() => void logout()} className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                <LogOut size={15} />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline">Log in</Link>
              <Link href="/register" className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90">Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
