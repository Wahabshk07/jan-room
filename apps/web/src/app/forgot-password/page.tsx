"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const response = await fetch("/api/bff/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Unable to process request.");
      setMessage(result.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      eyebrow="Account recovery"
      title="Forgot your password?"
      description="Enter the email address linked to your account. If it exists, we'll send you a secure reset link."
      footer={<Link href="/login" className="inline-flex items-center gap-2 font-medium text-primary underline-offset-4 hover:underline"><ArrowLeft size={14} /> Back to log in</Link>}
    >
      {message ? (
        <div role="status" className="border border-success/30 bg-success/5 p-4">
          <div className="flex items-center gap-2 font-medium text-success"><CheckCircle2 size={18} /> Check your inbox</div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{message}</p>
          <Button type="button" variant="outline" className="mt-5 w-full" onClick={() => setMessage("")}>Send another link</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-2"><Label htmlFor="recovery-email">Email address</Label><Input id="recovery-email" type="email" required maxLength={254} autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></div>
          {error && <p role="alert" className="border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading} className="h-11 w-full rounded-md font-semibold">{loading ? <LoaderCircle size={16} className="animate-spin" /> : <>Send reset link <ArrowRight size={16} /></>}</Button>
        </form>
      )}
    </AuthLayout>
  );
}
