"use client";

import Link from "next/link";
import { useAuth } from "./auth-provider";

export function SiteHeader() {
  const { user, loading, logout } = useAuth();
  return (
    <header className="flex h-20 items-center justify-between border-b border-white/10">
      <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#fe6603] text-black">♫</span>
        <span className="text-lg">jam<span className="text-[#fe6603]">room</span></span>
      </Link>
      <nav className="hidden gap-8 text-sm text-zinc-400 md:flex">
        <Link href="/rooms" className="hover:text-white">Discover rooms</Link>
        <a href="#how" className="hover:text-white">How it works</a>
      </nav>
      <div className="flex items-center gap-4">
        {loading ? <span aria-label="Loading account" className="h-8 w-24 animate-pulse rounded-full bg-white/10" /> : user ? <>
          <span className="hidden max-w-36 truncate text-sm text-zinc-300 sm:block" data-testid="account-name">{user.profile?.displayName ?? user.email}</span>
          <button type="button" onClick={() => void logout()} className="rounded-full border border-white/15 px-4 py-2.5 text-sm font-medium hover:bg-white/5">Sign out</button>
        </> : <>
          <Link href="/login" className="hidden text-sm text-zinc-300 sm:block">Log in</Link>
          <Link href="/register" className="rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-black hover:bg-orange-100">Get started</Link>
        </>}
      </div>
    </header>
  );
}
