"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowUpRight, LoaderCircle, Headphones } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setLoading(true);
    try {
      const response = await fetch("/api/bff/auth/forgot-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Unable to process request.");
      setMessage(result.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally { setLoading(false); }
  }

  return <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5 py-12">
    <Link href="/login" className="mb-10 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft size={14}/> Back to log in</Link>
    <div className="jr-panel p-7 sm:p-10">
      <span className="mb-8 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-[#160d09]"><Headphones size={19}/></span>
      <p className="jr-eyebrow">ACCOUNT RECOVERY</p>
      <h1 className="jr-display mt-3 text-4xl">Forgot your password?</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Enter the email address linked to your account. If it exists, we’ll send you a secure reset link.</p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <label className="block"><span className="jr-field-label">Email address</span><input className="jr-input" type="email" required maxLength={254} autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com"/></label>
        {error && <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-xs text-destructive">{error}</p>}
        {message && <p role="status" className="rounded-xl border border-success/20 bg-success/10 px-4 py-3 text-xs leading-5 text-success">{message}</p>}
        <button disabled={loading} className="jr-button-primary w-full">{loading?<LoaderCircle size={16} className="animate-spin"/>:"Send reset link"}{!loading&&<ArrowUpRight size={15}/>}</button>
      </form>
    </div>
  </main>;
}
