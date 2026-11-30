"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, LoaderCircle, Waves } from "lucide-react";
import { useAuth } from "./auth-provider";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { setSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch(`${API_URL}/api/v1/auth/${mode}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, ...(isRegister ? { displayName } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(Array.isArray(result.message) ? result.message.join(" ") : result.message ?? "Something went wrong. Please try again.");
        return;
      }
      setSession(result.accessToken, result.user);
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next?.startsWith("/") && !next.startsWith("//") ? next : "/");
    } catch {
      setError("Could not connect to Jam Room. Check that the API is running.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-5 py-12">
      <div className="grid w-full overflow-hidden rounded-[28px] border border-white/10 bg-[#111] shadow-2xl shadow-black/50 md:grid-cols-[.9fr_1.1fr]">
        <aside className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-gradient-to-br from-orange-500/90 via-[#702b12] to-[#170d0b] p-10 md:flex">
          <div className="absolute -right-24 top-28 h-80 w-80 rounded-full border border-white/15" />
          <div className="absolute -right-12 top-40 h-56 w-56 rounded-full border border-white/15" />
          <Link href="/" className="relative flex items-center gap-2.5 font-semibold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-black/20"><Waves size={20}/></span>jamroom</Link>
          <div className="relative max-w-sm"><p className="text-xs font-semibold tracking-[.2em] text-white/70">GOOD MUSIC TRAVELS</p><h1 className="mt-5 text-5xl font-semibold leading-[1.04] tracking-[-.05em]">The best part<br/>is listening<br/>together.</h1><p className="mt-5 max-w-xs text-sm leading-6 text-white/70">Find your people. Share the tracks. Make a room feel like your room.</p></div>
          <p className="relative text-xs text-white/50">Your music. Your people. In sync.</p>
        </aside>
        <section className="flex min-h-[620px] flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
          <Link href="/" className="mb-12 inline-flex w-fit items-center gap-2 text-xs text-zinc-500 transition hover:text-white"><ArrowLeft size={14}/> Back to home</Link>
          <div className="mb-8 md:hidden"><span className="inline-flex items-center gap-2 rounded-lg bg-[#fe6603] p-2 text-black"><Waves size={18}/></span></div>
          <p className="text-xs font-semibold tracking-[.18em] text-[#fe6603]">{isRegister ? "YOUR NEXT LISTENING SESSION STARTS HERE" : "GOOD TO HAVE YOU BACK"}</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight">{isRegister ? "Create your account" : "Welcome back"}</h2>
          <p className="mt-2 text-sm text-zinc-500">{isRegister ? "Make a home for the music you love." : "Pick up where the music left off."}</p>
          <form onSubmit={handleSubmit} className="mt-9 space-y-5">
            {isRegister && <label className="block"><span className="mb-2 block text-xs font-medium text-zinc-300">Display name</span><input required minLength={2} maxLength={60} autoComplete="nickname" value={displayName} onChange={(e)=>setDisplayName(e.target.value)} placeholder="How should we call you?" className="w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-orange-500/70"/></label>}
            <label className="block"><span className="mb-2 block text-xs font-medium text-zinc-300">Email address</span><input required type="email" maxLength={254} autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-orange-500/70"/></label>
            <label className="block"><span className="mb-2 block text-xs font-medium text-zinc-300">Password</span><input required type="password" minLength={isRegister ? 10 : 1} maxLength={128} autoComplete={isRegister ? "new-password" : "current-password"} value={password} onChange={(e)=>setPassword(e.target.value)} placeholder={isRegister ? "At least 10 characters" : "Your password"} className="w-full rounded-xl border border-white/10 bg-white/[.04] px-4 py-3.5 text-sm outline-none transition placeholder:text-zinc-600 focus:border-orange-500/70"/></label>
            {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
            <button disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#fe6603] px-5 py-3.5 text-sm font-semibold text-black transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60">{submitting ? <LoaderCircle className="animate-spin" size={17}/> : null}{isRegister ? "Create account" : "Log in"}{!submitting && <ArrowUpRight size={16}/>}</button>
          </form>
          <p className="mt-7 text-center text-sm text-zinc-500">{isRegister ? "Already have an account?" : "New to Jam Room?"} <Link className="font-medium text-orange-300 hover:text-orange-200" href={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Create an account"}</Link></p>
        </section>
      </div>
    </main>
  );
}
