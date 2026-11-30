"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, LockKeyhole } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { roomsRequest } from "@/lib/rooms-api";

export default function AcceptInvitePage(){
  const {token}=useParams<{token:string}>();
  const router=useRouter();
  const {accessToken,user,loading}=useAuth();
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function accept(){
    if(!accessToken){router.push(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);return;}
    setBusy(true);setError("");
    try{
      const result=await roomsRequest<{roomId:string}>("/invites/accept",accessToken,{method:"POST",body:JSON.stringify({token})});
      router.replace(`/rooms/${result.roomId}`);
    }catch(e){setError(e instanceof Error?e.message:"This invitation could not be accepted.");}
    finally{setBusy(false);}
  }
  useEffect(()=>{if(!loading&&!user){/* keep the invitation visible until the user chooses to sign in */}},[loading,user]);
  return <main className="mx-auto min-h-screen max-w-[1400px] px-5 sm:px-8 lg:px-12"><SiteHeader/><section className="mx-auto max-w-lg py-24 text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-orange-400/20 bg-orange-400/10 text-orange-300"><LockKeyhole size={26}/></div><p className="mt-7 text-xs font-semibold tracking-[.18em] text-[#fe6603]">YOU'RE INVITED</p><h1 className="mt-3 text-3xl font-semibold">Join the listening room</h1><p className="mt-3 text-sm leading-6 text-zinc-500">This private invitation is intended for Jam Room members. Sign in or create an account to continue.</p>{error&&<p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}<button disabled={busy||loading} onClick={()=>void accept()} className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#fe6603] px-6 py-3.5 text-sm font-semibold text-black disabled:opacity-50">{busy?"Joining...":user?"Accept invitation":"Sign in to accept"}<ArrowUpRight size={16}/></button>{!user&&<p className="mt-5 text-xs text-zinc-500">New here? <Link href={`/register?next=${encodeURIComponent(`/invite/${token}`)}`} className="text-orange-300">Create an account</Link></p>}</section></main>;
}
