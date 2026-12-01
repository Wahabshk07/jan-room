"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Headphones, LogOut, Plus, Radio } from "lucide-react";
import { useAuth } from "./auth-provider";
export function SiteHeader(){
 const {user,loading,logout,sessionError,retrySession}=useAuth();const pathname=usePathname();const active=pathname==="/rooms"||pathname.startsWith("/rooms/");
 return <header className="jr-header -mx-5 px-5 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12"><div className="mx-auto flex h-full max-w-[1400px] items-center justify-between gap-4">
 <Link href="/" aria-label="Jam Room home" className="jr-wordmark flex shrink-0 items-center gap-3 font-semibold"><span className="jr-mark grid h-9 w-9 place-items-center rounded-[11px] bg-[#ff7447] text-[#170d09]"><Headphones size={18} strokeWidth={2.3}/></span><span className="text-[17px]">jam<span className="text-[#ff926d]">room</span><span className="ml-1 align-top text-[9px] font-medium tracking-[.16em] text-zinc-600">BETA</span></span></Link>
 <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex"><Link href="/rooms" aria-current={active?"page":undefined} className="jr-nav-link inline-flex items-center gap-2 text-[13px] font-medium"><Radio size={14}/> Discover</Link><Link href="/#how" className="jr-nav-link text-[13px] font-medium">How it works</Link></nav>
 <div className="flex shrink-0 items-center gap-2 sm:gap-4">{loading?<span aria-label="Loading account" className="h-9 w-24 animate-pulse rounded-xl bg-white/[.07]"/>:sessionError?<button type="button" onClick={()=>void retrySession()} className="text-xs text-amber-300 hover:text-white">Session unavailable · Retry</button>:user?<><span className="hidden max-w-40 truncate text-xs text-zinc-400 sm:block" data-testid="account-name">{user.profile?.displayName??user.email}</span><Link href="/rooms/new" className="jr-button-primary !min-h-9 !rounded-[10px] !px-3 !text-xs"><Plus size={14}/><span className="hidden sm:inline">New room</span><span className="sm:hidden">Create</span></Link><button type="button" aria-label="Sign out" onClick={()=>void logout()} className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"><LogOut size={15}/></button></>:<><Link href="/login" className="hidden text-[13px] font-medium text-zinc-300 hover:text-white sm:block">Log in</Link><Link href="/register" className="jr-button-primary !min-h-9 !rounded-[10px] !px-4 !text-xs">Get started</Link></>}</div>
 </div></header>;
}
