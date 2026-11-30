"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LockKeyhole, Plus, Search, Users } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { Room, roomsRequest } from "@/lib/rooms-api";

type RoomPage = { items: Room[]; pagination: { page: number; limit: number; total: number; totalPages: number } };

export default function RoomsPage() {
  const { accessToken, user, loading } = useAuth();
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    let active = true;
    const fetchRooms = async () => {
      try {
        const result = await roomsRequest<RoomPage>(`?page=${page}&limit=12&search=${encodeURIComponent(search)}`);
        if (!active) return;
        setRooms(result.items);
        setTotalPages(Math.max(1, result.pagination.totalPages));
        setError("");
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not load rooms.");
      }
    };
    void Promise.resolve().then(fetchRooms);
    return () => { active = false; };
  }, [page, search]);

  async function join(roomId: string) {
    if (!accessToken) { router.push("/login"); return; }
    setBusyId(roomId);
    try {
      await roomsRequest(`/${roomId}/join`, accessToken, { method: "POST" });
      router.push(`/rooms/${roomId}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not join room."); }
    finally { setBusyId(""); }
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-16 sm:px-8 lg:px-12">
      <SiteHeader />
      <section className="py-14 sm:py-20">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div><p className="text-xs font-semibold tracking-[.18em] text-[#fe6603]">FIND YOUR FREQUENCY</p><h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Explore rooms</h1><p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">Find a listening room that feels right, or start one and bring your people together.</p></div>
          {!loading && user && <Link href="/rooms/new" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#fe6603] px-5 py-3 text-sm font-semibold text-black hover:bg-orange-400"><Plus size={16}/> Create a room</Link>}
        </div>
        <div className="mt-9 flex max-w-xl items-center gap-3 rounded-xl border border-white/10 bg-white/[.035] px-4 py-3.5"><Search size={17} className="text-zinc-500"/><input aria-label="Search rooms" value={search} onChange={(e)=>{setPage(1);setSearch(e.target.value);}} placeholder="Search by room name..." className="w-full bg-transparent text-sm outline-none placeholder:text-zinc-600"/></div>
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room)=><article key={room.id} className="rounded-2xl border border-white/10 bg-white/[.025] p-5 transition hover:border-white/20">
            <div className="flex items-start justify-between gap-3"><div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-orange-400/30 to-rose-950/60 text-lg font-semibold">{room.name.slice(0,1).toUpperCase()}</div><span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-[10px] tracking-wide text-zinc-400">{room.visibility === "PRIVATE" ? <LockKeyhole size={11}/> : null}{room.visibility}</span></div>
            <h2 className="mt-5 text-lg font-semibold">{room.name}</h2><p className="mt-2 min-h-10 text-sm leading-5 text-zinc-500">{room.description || "A room for good music and good company."}</p>
            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-zinc-500"><span>Hosted by {room.host.displayName || "Jam Room member"}</span><span className="inline-flex items-center gap-1"><Users size={13}/>{room.memberCount}/{room.capacity}</span></div>
            <button disabled={busyId === room.id || room.memberCount >= room.capacity} onClick={()=>void join(room.id)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm font-medium transition hover:border-orange-400/40 hover:bg-orange-400/5 disabled:cursor-not-allowed disabled:opacity-40">{room.memberCount >= room.capacity ? "Room full" : busyId === room.id ? "Joining..." : "Join room"}<ArrowUpRight size={15}/></button>
          </article>)}
        </div>
        {!rooms.length && !error && <div className="mt-12 rounded-2xl border border-dashed border-white/10 py-16 text-center"><p className="font-medium">No rooms found</p><p className="mt-2 text-sm text-zinc-500">Try another search or create the first room.</p></div>}
        <div className="mt-9 flex items-center justify-between text-sm text-zinc-500"><button disabled={page <= 1} onClick={()=>setPage(p=>p-1)} className="rounded-lg border border-white/10 px-4 py-2 disabled:opacity-30">Previous</button><span>Page {page} of {totalPages}</span><button disabled={page >= totalPages} onClick={()=>setPage(p=>p+1)} className="rounded-lg border border-white/10 px-4 py-2 disabled:opacity-30">Next</button></div>
      </section>
    </main>
  );
}
