"use client";

import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, LoaderCircle } from "lucide-react";

function ResetPasswordForm() {
  const params = useSearchParams(); const router = useRouter();
  const token = params.get("token") ?? "";
  const [password,setPassword]=useState(""); const [confirm,setConfirm]=useState("");
  const [error,setError]=useState(""); const [loading,setLoading]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");
    if(password!==confirm){setError("The passwords do not match.");return;}
    setLoading(true);
    try{
      const response=await fetch("/api/bff/auth/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token,password})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.message??"This reset link is invalid or expired.");
      router.replace("/login?passwordReset=1");
    }catch(cause){setError(cause instanceof Error?cause.message:"Please try again.");}
    finally{setLoading(false);}
  }
  return <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-5 py-12">
    <Link href="/login" className="mb-10 inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft size={14}/> Back to log in</Link>
    <div className="jr-panel p-7 sm:p-10">
      <p className="jr-eyebrow">ACCOUNT RECOVERY</p><h1 className="jr-display mt-3 text-4xl">Choose a new password.</h1>
      <p className="mt-3 text-sm text-muted-foreground">Use at least 10 characters. This will sign out your other sessions.</p>
      {!token?<p role="alert" className="mt-6 text-sm text-destructive">This reset link is missing its token. Request a new one.</p>:<form onSubmit={submit} className="mt-8 space-y-5">
        <label className="block"><span className="jr-field-label">New password</span><input className="jr-input" type="password" required minLength={10} maxLength={128} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
        <label className="block"><span className="jr-field-label">Confirm password</span><input className="jr-input" type="password" required minLength={10} maxLength={128} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label>
        {error&&<p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-xs text-destructive">{error}</p>}
        <button disabled={loading} className="jr-button-primary w-full">{loading?<LoaderCircle size={16} className="animate-spin"/>:"Update password"}{!loading&&<ArrowUpRight size={15}/>}</button>
      </form>}
    </div>
  </main>;
}
export default function ResetPasswordPage(){return <Suspense fallback={<main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading reset form…</main>}><ResetPasswordForm/></Suspense>;}
