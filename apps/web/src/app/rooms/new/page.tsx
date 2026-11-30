"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole, Radio } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { roomsRequest } from "@/lib/rooms-api";

export default function CreateRoomPage() {
  const router = useRouter();
  const { accessToken, user, loading } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [capacity, setCapacity] = useState(20);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!accessToken) { router.replace("/login"); return; }
    setBusy(true); setError("");
    try {
      const room = await roomsRequest<{id:string}>("", accessToken, { method: "POST", body: JSON.stringify({ name, description, visibility, capacity }) });
      router.replace(`/rooms/${room.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create room."); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="mx-auto max-w-[1400px] px-5"><SiteHeader/><p className="py-20 text-sm text-zinc-500">Loading your account...</p></main>;
  if (!user) return <main className="mx-auto max-w-[1400px] px-5"><SiteHeader/><div className="py-20"><h1 className="text-3xl font-semibold">Log in to create a room</h1><Link href="/login" className="mt-5 inline-block text-orange-300">Continue to login →</Link></div></main>;

  return <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-16 sm:px-8 lg:px-12"><SiteHeader/><section className="mx-auto max-w-2xl py-12 sm:py-16">
    <Link href="/rooms" className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-white"><ArrowLeft size={14}/> All rooms</Link>
    <p className="mt-9 text-xs font-semibold tracking-[.18em] text-[#fe6603]">MAKE IT YOURS</p><h1 className="mt-3 text-4xl font-semibold tracking-tight">Create a room</h1><p className="mt-3 text-sm text-zinc-500">Set the vibe. Invite your people. The host starts the session.</p>
    <form onSubmit={submit} className="mt-9 space-y-6 rounded-2xl border border-white/10 bg-white/[.025] p-6 sm:p-8">
      <label className="block"><span className="mb-2 block text-sm font-medium">Room name</span><input required minLength={3} maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Late night frequencies" className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none focus:border-orange-500/70"/></label>
      <label className="block"><span className="mb-2 block text-sm font-medium">Description <span className="text-zinc-600">(optional)</span></span><textarea maxLength={280} rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="What are we listening to?" className="w-full resize-y rounded-xl border border-white/10 bg-black/30 px-4 py-3.5 text-sm outline-none focus:border-orange-500/70"/></label>
      <fieldset><legend className="mb-3 text-sm font-medium">Who can join?</legend><div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={()=>setVisibility("PUBLIC")} className={`rounded-xl border p-4 text-left ${visibility==="PUBLIC"?"border-orange-400/50 bg-orange-400/[.07]":"border-white/10 bg-black/20"}`}><Radio className="mb-3 text-orange-300" size={18}/><span className="block text-sm font-semibold">Public</span><span className="mt-1 block text-xs text-zinc-500">Discoverable by everyone</span></button>
        <button type="button" onClick={()=>setVisibility("PRIVATE")} className={`rounded-xl border p-4 text-left ${visibility==="PRIVATE"?"border-orange-400/50 bg-orange-400/[.07]":"border-white/10 bg-black/20"}`}><LockKeyhole className="mb-3 text-orange-300" size={18}/><span className="block text-sm font-semibold">Private</span><span className="mt-1 block text-xs text-zinc-500">Invite link required</span></button>
      </div></fieldset>
      <label className="block"><span className="mb-2 block text-sm font-medium">Maximum members</span><select value={capacity} onChange={e=>setCapacity(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-[#171717] px-4 py-3.5 text-sm outline-none focus:border-orange-500/70">{[2,5,10,20,30,50,100].map(v=><option key={v} value={v}>{v} people</option>)}</select></label>
      {error && <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
      <button disabled={busy} className="w-full rounded-xl bg-[#fe6603] px-5 py-3.5 text-sm font-semibold text-black hover:bg-orange-400 disabled:opacity-50">{busy?"Creating room...":"Create room"}</button>
    </form>
  </section></main>;
}
