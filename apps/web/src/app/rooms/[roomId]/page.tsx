"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FormEvent } from "react";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Copy, LockKeyhole, Radio, Users } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { Room, roomsRequest } from "@/lib/rooms-api";

type Member = { userId:string; displayName:string|null; role:"HOST"|"MEMBER"; avatarUrl:string|null; joinedAt:string };
type InviteRecord = { id:string; expiresAt:string; maxUses:number|null; useCount:number; revokedAt:string|null; createdAt:string };

export default function RoomDetailsPage() {
  const { roomId } = useParams<{roomId:string}>();
  const router = useRouter();
  const { accessToken, loading } = useAuth();
  const [room,setRoom]=useState<Room|null>(null);
  const [members,setMembers]=useState<Member[]>([]);
  const [invites,setInvites]=useState<InviteRecord[]>([]);
  const [editing,setEditing]=useState(false);
  const [editName,setEditName]=useState("");
  const [editDescription,setEditDescription]=useState("");
  const [editVisibility,setEditVisibility]=useState<"PUBLIC"|"PRIVATE">("PUBLIC");
  const [editCapacity,setEditCapacity]=useState(20);
  const [isHost,setIsHost]=useState(false);
  const [isMember,setIsMember]=useState(false);
  const [error,setError]=useState("");
  const [invite,setInvite]=useState("");
  const [busy,setBusy]=useState(false);
  const load=useCallback(async()=>{
    try{
      const data=await roomsRequest<Room>(`/${roomId}`,accessToken);
      setRoom(data);
      setEditName(data.name);
      setEditDescription(data.description ?? "");
      setEditVisibility(data.visibility);
      setEditCapacity(data.capacity);
      if(accessToken){
        const mine=await roomsRequest<Array<Room & {role:"HOST"|"MEMBER"}>>("/mine",accessToken);
        const membership=mine.find(r=>r.id===roomId);
        setIsMember(Boolean(membership));
        setIsHost(membership?.role==="HOST");
        if(membership){
          const memberData=await roomsRequest<Member[]>(`/${roomId}/members`,accessToken);
          setMembers(memberData);
          if(membership.role==="HOST"){
            setInvites(await roomsRequest<InviteRecord[]>(`/${roomId}/invites`,accessToken));
          }else{
            setInvites([]);
          }
        }else{
          setMembers([]);
          setInvites([]);
        }
      }else{
        setIsMember(false);
        setIsHost(false);
        setMembers([]);
        setInvites([]);
      }
      setError("");
    }catch(e){setError(e instanceof Error?e.message:"Could not load room.");}
  },[roomId,accessToken]);
  useEffect(()=>{if(!loading)void Promise.resolve().then(load);},[loading,load]);

  async function updateRoom(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!accessToken)return;
    setBusy(true);
    try{
      const updated=await roomsRequest<Room>(`/${roomId}`,accessToken,{method:"PATCH",body:JSON.stringify({name:editName,description:editDescription,visibility:editVisibility,capacity:editCapacity})});
      setRoom(updated);
      setEditing(false);
      await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not update room.");}
    finally{setBusy(false);}
  }
  async function revokeInvite(inviteId:string){
    if(!accessToken)return;
    setBusy(true);
    try{
      await roomsRequest(`/${roomId}/invites/${inviteId}`,accessToken,{method:"DELETE"});
      setInvites(current=>current.map(invite=>invite.id===inviteId?{...invite,revokedAt:new Date().toISOString()}:invite));
    }catch(e){setError(e instanceof Error?e.message:"Could not revoke invitation.");}
    finally{setBusy(false);}
  }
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
      <div className="mt-8 flex flex-wrap gap-3">{isMember&&<Link href={`/rooms/${roomId}/music`} className="rounded-xl border border-orange-400/30 bg-orange-400/10 px-5 py-3 text-sm font-medium text-orange-200 hover:bg-orange-400/15">Open music room</Link>}{isHost&&!editing&&<button disabled={busy} onClick={()=>setEditing(true)} className="rounded-xl border border-white/15 px-5 py-3 text-sm hover:bg-white/5">Edit room</button>}{isHost&&<button disabled={busy} onClick={()=>void createInvite()} className="inline-flex items-center gap-2 rounded-xl bg-[#fe6603] px-5 py-3 text-sm font-semibold text-black disabled:opacity-50">Create invite link <Copy size={15}/></button>}{accessToken&&isMember&&!isHost&&<button disabled={busy} onClick={()=>void leave()} className="rounded-xl border border-white/15 px-5 py-3 text-sm hover:bg-white/5">Leave room</button>}{room.visibility==="PUBLIC"&&!isMember&&<button disabled={busy} onClick={()=>void join()} className="rounded-xl bg-[#fe6603] px-5 py-3 text-sm font-semibold text-black hover:bg-orange-400 disabled:opacity-50">{busy?"Joining...":"Join room"}</button>}{isHost&&<button disabled={busy} onClick={()=>void removeRoom()} className="rounded-xl border border-red-500/20 px-5 py-3 text-sm text-red-300 hover:bg-red-500/10">Delete room</button>}</div>
      {invite&&<p className="mt-4 break-all rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-300">Invite copied: {invite}</p>}
    </div>
    {isHost&&editing&&<form onSubmit={updateRoom} className="mt-6 space-y-4 rounded-2xl border border-white/10 bg-white/[.025] p-6">
      <h2 className="font-semibold">Edit room settings</h2>
      <label className="block text-sm">Room name<input required minLength={3} maxLength={80} value={editName} onChange={e=>setEditName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-orange-500/70"/></label>
      <label className="block text-sm">Description<textarea maxLength={280} rows={3} value={editDescription} onChange={e=>setEditDescription(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 outline-none focus:border-orange-500/70"/></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm">Visibility<select value={editVisibility} onChange={e=>setEditVisibility(e.target.value as "PUBLIC"|"PRIVATE")} className="mt-2 w-full rounded-xl border border-white/10 bg-[#171717] px-4 py-3"><option value="PUBLIC">Public</option><option value="PRIVATE">Private</option></select></label><label className="block text-sm">Capacity<select value={editCapacity} onChange={e=>setEditCapacity(Number(e.target.value))} className="mt-2 w-full rounded-xl border border-white/10 bg-[#171717] px-4 py-3">{[2,5,10,20,30,50,100].map(v=><option key={v} value={v}>{v} members</option>)}</select></label></div>
      <div className="flex gap-3"><button disabled={busy} className="rounded-xl bg-[#fe6603] px-5 py-3 text-sm font-semibold text-black disabled:opacity-50">{busy?"Saving...":"Save changes"}</button><button type="button" onClick={()=>setEditing(false)} className="rounded-xl border border-white/15 px-5 py-3 text-sm">Cancel</button></div>
    </form>}
    {isHost&&<section className="mt-6 rounded-2xl border border-white/10 bg-white/[.025] p-6"><h2 className="font-semibold">Invitation links</h2><div className="mt-4 space-y-3">{invites.map(item=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.06] pb-3 last:border-0"><div><p className="text-sm">{item.maxUses===null?"Unlimited uses":`${item.useCount}/${item.maxUses} uses`}</p><p className="mt-1 text-xs text-zinc-500">Expires {new Date(item.expiresAt).toLocaleString()}</p></div>{item.revokedAt?<span className="text-xs text-red-300">Revoked</span>:<button disabled={busy} onClick={()=>void revokeInvite(item.id)} className="rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10">Revoke</button>}</div>)}{!invites.length&&<p className="text-sm text-zinc-500">No invitation links yet.</p>}</div></section>}
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[.025] p-6"><h2 className="font-semibold">Room members</h2>{!accessToken?<p className="mt-3 text-sm text-zinc-500"><Link href="/login" className="text-orange-300">Log in</Link> to see the member list.</p>:<div className="mt-5 space-y-3">{members.map(m=><div key={m.userId} className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-xs font-semibold">{(m.displayName||"J").slice(0,1).toUpperCase()}</div><span className="text-sm">{m.displayName||"Jam Room member"}</span></div><span className="text-[10px] tracking-widest text-zinc-500">{m.role}</span></div>)}</div>}</div></>}
  </section></main>;
}
