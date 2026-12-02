import Link from "next/link";
import { Copy, LockKeyhole, Radio, Users } from "lucide-react";
import type { Room } from "@/lib/rooms-api";
import type { RoomInvite, RoomMember } from "../types";

export function RoomOverview({ room, roomId, isMember, isHost, busy, inviteLink, onEdit, onInvite, onJoin, onLeave, onDelete }: {
  room: Room; roomId: string; isMember: boolean; isHost: boolean; busy: boolean; inviteLink: string;
  onEdit: () => void; onInvite: () => void; onJoin: () => void; onLeave: () => void; onDelete: () => void;
}) {
  return <div className="jr-panel relative mt-7 overflow-hidden p-6 sm:p-10">
    <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border border-white/[.06]" />
    <div className="relative">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[9px] font-bold tracking-[.16em] text-zinc-400">{room.visibility === "PRIVATE" ? <LockKeyhole size={12} /> : <Radio size={12} />}{room.visibility} ROOM</span>
        <span className="inline-flex items-center gap-2 text-[11px] tabular-nums text-zinc-400"><Users size={14} />{room.memberCount} / {room.capacity} members</span>
      </div>
      <p className="jr-eyebrow mt-9">A place to listen together</p>
      <h1 className="jr-display mt-3 break-words text-5xl sm:text-6xl">{room.name}</h1>
      <p className="mt-4 max-w-2xl text-[13px] leading-6 text-zinc-400">{room.description || "A room for good music and good company."}</p>
      <p className="mt-5 text-[11px] text-zinc-500">Hosted by {room.host.displayName || "Jam Room member"}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {isMember && <Link href={"/rooms/" + roomId + "/music"} className="jr-button-secondary">Open music room</Link>}
        {isHost && <button type="button" disabled={busy} onClick={onEdit} className="jr-button-secondary">Edit room</button>}
        {isHost && <button type="button" disabled={busy} onClick={onInvite} className="jr-button-primary"><Copy size={14} /> Create invite link</button>}
        {isMember && !isHost && <button type="button" disabled={busy} onClick={onLeave} className="jr-button-secondary">Leave room</button>}
        {room.visibility === "PUBLIC" && !isMember && <button type="button" disabled={busy} onClick={onJoin} className="jr-button-primary">{busy ? "Joining…" : "Join room"}</button>}
        {isHost && <button type="button" disabled={busy} onClick={onDelete} className="rounded-xl border border-red-400/20 px-4 text-xs font-semibold text-red-300 hover:bg-red-400/[.08]">Delete room</button>}
      </div>
      {inviteLink && <div className="mt-5 rounded-xl border border-[#d7f36a]/20 bg-[#d7f36a]/[.05] p-4">
        <p className="text-[10px] font-semibold tracking-widest text-[#d7f36a]">INVITATION LINK · EXPIRES IN 24 HOURS</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row"><input readOnly aria-label="Invitation link" value={inviteLink} className="jr-input min-w-0 flex-1" /><button type="button" onClick={() => void navigator.clipboard.writeText(inviteLink)} className="jr-button-secondary !min-h-11"><Copy size={13} /> Copy link</button></div>
      </div>}
    </div>
  </div>;
}

export function RoomMembers({ members, authenticated }: { members: RoomMember[]; authenticated: boolean }) {
  return <section className="jr-panel mt-6 p-6">
    <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">In this room</h2><span className="text-[10px] text-zinc-500">{members.length} members</span></div>
    {!authenticated ? <p className="mt-4 text-xs text-zinc-500"><Link href="/login" className="text-[#ff926d]">Log in</Link> to see who’s here.</p> : (
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{members.map((member) => <div key={member.userId} className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[.06] text-xs font-semibold">{(member.displayName || "J").slice(0, 1).toUpperCase()}</div><span className="truncate text-xs">{member.displayName || "Jam Room member"}</span></div>
        <span className="text-[9px] tracking-[.14em] text-zinc-500">{member.role}</span>
      </div>)}</div>
    )}
  </section>;
}

export function RoomInvitations({ invites, busy, onRevoke }: { invites: RoomInvite[]; busy: boolean; onRevoke: (id: string) => void }) {
  return <section className="jr-panel mt-6 p-6">
    <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Invitation links</h2><span className="text-[10px] text-zinc-500">{invites.length} total</span></div>
    <div className="mt-5 space-y-4">{invites.map((invite) => <div key={invite.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[.07] pb-4 last:border-0 last:pb-0">
      <div><p className="text-xs font-medium">{invite.maxUses === null ? "Unlimited uses" : invite.useCount + "/" + invite.maxUses + " uses"}</p><p className="mt-1 text-[10px] text-zinc-500">Expires {new Date(invite.expiresAt).toLocaleString()}</p></div>
      {invite.revokedAt ? <span className="text-[10px] text-red-300">Revoked</span> : <button type="button" disabled={busy} onClick={() => onRevoke(invite.id)} className="rounded-lg border border-red-400/20 px-3 py-2 text-[10px] text-red-300 hover:bg-red-400/[.08]">Revoke link</button>}
    </div>)}
    {!invites.length && <p className="text-xs text-zinc-500">No invitation links yet. Create one to bring people in.</p>}</div>
  </section>;
}
