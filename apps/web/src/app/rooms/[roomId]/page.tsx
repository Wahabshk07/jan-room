"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Copy, LockKeyhole, Radio, Users } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { Room, roomsRequest } from "@/lib/rooms-api";

type Member = { userId:string; displayName:string|null; role:"HOST"|"MEMBER"; avatarUrl:string|null; joinedAt:string };

export default function RoomDetailsPage() {
  const { roomId } = useParams<{roomId:string}>();
  const router = useRouter();
  const { accessToken, user, loading } = useAuth();
  const [room,setRoom]=useState<Room|null>(null);
  const [members,setMembers]=useState<Member[]>([]);
  const [isHost,setIsHost]=useState(false);
  const [isMember,setIsMember]=useState(false);
  const [error,setError]=useState("");
  const [invite,setInvite]=useState("");
  const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{
    try{
      const data=await roomsRequest<Room>(`/${roomId}`,accessToken);
      setRoom(data);
      if(accessToken){
        const mine=await roomsRequest<Array<Room & {role:"HOST"|"MEMBER"}>>("/mine",accessToken);
        const membership=mine.find(r=>r.id===roomId);
        setIsMember(Boolean(membership));
        setIsHost(membership?.role==="HOST");
        if(membership){
          const memberData=await roomsRequest<Member[]>(`/${roomId}/members`,accessToken);
          setMembers(memberData);
        }else{
          setMembers([]);
        }
      }else{
        setIsMember(false);
        setIsHost(false);
        setMembers([]);
      }
      setError("");
    }catch(e){setError(e instanceof Error?e.message:"Could not load room.");}
  },[roomId,accessToken]);
  useEffect(()=>{if(!loading)void load();},[loading,load]);

  async function createInvite(){
    if(!accessToken)return;
    setBusy(true);
    try{
      const result=await roomsRequest<{token:string}> (`/${roomId}/invites`,accessToken,{method:"POST",body:JSON.stringify({maxUses:10,expiresInMinutes:1440})});
      const link=`${window.location.origin}/invite/${result.token}`;
      setInvite(link);
      await navigator.clipboard.writeText(link);
    }catch(e){setError(e instanceof Error?e.message:"Could not create invitation.");}
    finally{setBusy(false);}
  }
  async function join(){
    if(!accessToken){router.push("/login");return;}
    setBusy(true);
    try{await roomsRequest(`/${roomId}/join`,accessToken,{method:"POST"});await load();}
    catch(e){setError(e instanceof Error?e.message:"Could not join room.");}
    finally{setBusy(false);}
  }
  async function leave(){
    if(!accessToken)return;
    setBusy(true);
    try{await roomsRequest(`/${roomId}/leave`,accessToken,{method:"POST"});router.replace("/rooms");}
    catch(e){setError(e instanceof Error?e.message:"Could not leave room.");}
    finally{setBusy(false);}
  }
  async function removeRoom(){
    if(!accessToken||!window.confirm("Delete this room and its invitations? This cannot be undone."))return;
    setBusy(true);
    try{await roomsRequest(`/${roomId}`,accessToken,{method:"DELETE"});router.replace("/rooms");}
    catch(e){setError(e instanceof Error?e.message:"Could not delete room.");}
    finally{setBusy(false);}
  }

  return <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-16 sm:px-8 lg:px-12"><SiteHeader/><section className="mx-auto max-w-4xl py-12">
    <Link href="/rooms" className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-white"><ArrowLeft size={14}/> Discover rooms</Link>
    {error&&!room?<div role="alert" className="mt-10 rounded-xl border border-red-500/20 bg-red-500/10 p-5 text-sm text-red-300">{error} <Link href="/rooms" className="ml-2 underline">Browse rooms</Link></div>:null}
    {room&&<><div className="mt-8 rounded-3xl border border-white/10 bg-gradient-to-br from-orange-500/10 via-white/[.025] to-transparent p-7 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3"><span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[10px] tracking-widest text-zinc-400">{room.visibility==="PRIVATE"?<LockKeyhole size={12}/>:<Radio size={12}/>} {room.visibility} ROOM</span><span className="inline-flex items-center gap-2 text-xs text-zinc-400"><Users size={14}/>{room.memberCount} / {room.capacity} members</span></div>
      <h1 className="mt-7 text-4xl font-semibold tracking-tight sm:text-5xl">{room.name}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">{room.description||"A room for good music and good company."}</p><p className="mt-5 text-xs text-zinc-500">Hosted by {room.host.displayName||"Jam Room member"}</p>
      <div className="mt-8 flex flex-wrap gap-3">{isHost&&<button disabled={busy} onClick={()=>void createInvite()} className="inline-flex items-center gap-2 rounded-xl bg-[#fe6603] px-5 py-3 text-sm font-semibold text-black disabled:opacity-50">Create invite link <Copy size={15}/></button>}{accessToken&&isMember&&!isHost&&<button disabled={busy} onClick={()=>void leave()} className="rounded-xl border border-white/15 px-5 py-3 text-sm hover:bg-white/5">Leave room</button>}{room.visibility==="PUBLIC"&&!isMember&&<button disabled={busy} onClick={()=>void join()} className="rounded-xl bg-[#fe6603] px-5 py-3 text-sm font-semibold text-black hover:bg-orange-400 disabled:opacity-50">{busy?"Joining...":"Join room"}</button>}{isHost&&<button disabled={busy} onClick={()=>void removeRoom()} className="rounded-xl border border-red-500/20 px-5 py-3 text-sm text-red-300 hover:bg-red-500/10">Delete room</button>}</div>
      {invite&&<p className="mt-4 break-all rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-300">Invite copied: {invite}</p>}
    </div>
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[.025] p-6"><h2 className="font-semibold">Room members</h2>{!accessToken?<p className="mt-3 text-sm text-zinc-500"><Link href="/login" className="text-orange-300">Log in</Link> to see the member list.</p>:<div className="mt-5 space-y-3">{members.map(m=><div key={m.userId} className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-xs font-semibold">{(m.displayName||"J").slice(0,1).toUpperCase()}</div><span className="text-sm">{m.displayName||"Jam Room member"}</span></div><span className="text-[10px] tracking-widest text-zinc-500">{m.role}</span></div>)}</div>}</div></>}
  </section></main>;
}
