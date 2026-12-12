"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useParams } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { RoomDeleteDialog } from "@/features/rooms/components/room-delete-dialog";
import { RoomEditForm } from "@/features/rooms/components/room-edit-form";
import { RoomInvitations, RoomMembers, RoomOverview } from "@/features/rooms/components/room-details-sections";
import { useRoomDetails } from "@/features/rooms/hooks/use-room-details";

export default function RoomDetailsPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const { accessToken, loading } = useAuth();
  const details = useRoomDetails(roomId, accessToken, loading);
  return (
    <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-16 sm:px-8 lg:px-12">
      <SiteHeader />
      <section className="mx-auto max-w-4xl py-10 sm:py-14">
        <Link href="/rooms" className="inline-flex items-center gap-2 text-[11px] text-muted-foreground hover:text-foreground"><ArrowLeft size={14} /> Discover rooms</Link>
        {details.loadingRoom && !details.room && (
          <div aria-label="Loading room" className="mt-10 space-y-4">
            <div className="h-10 w-2/3 animate-pulse rounded-lg bg-muted" />
            <div className="h-40 animate-pulse rounded-2xl bg-muted" />
          </div>
        )}
        {details.error && !details.room && !details.loadingRoom && (
          <div role="alert" className="mt-10 rounded-xl border border-destructive/20 bg-destructive/10 p-5 text-sm text-destructive">
            <p>{details.error}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={details.reload} className="jr-button-secondary !min-h-10">Try again</button>
              <Link href="/rooms" className="jr-button-secondary !min-h-10">Browse rooms</Link>
            </div>
          </div>
        )}
        {details.room && <>
          <RoomOverview room={details.room} roomId={roomId} isMember={details.isMember} isHost={details.isHost} busy={details.busy} inviteLink={details.inviteLink}
            onEdit={() => details.setEditing(true)} onInvite={() => void details.createInvite()} onJoin={() => void details.joinRoom()}
            onLeave={() => void details.leaveRoom()} onDelete={() => details.setConfirmDelete(true)} />
          {details.error && <p role="alert" className="mt-5 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-[12px] text-destructive">{details.error}</p>}
          {details.editing && details.isHost && <RoomEditForm name={details.editName} description={details.editDescription} visibility={details.editVisibility} capacity={details.editCapacity} busy={details.busy}
            onNameChange={details.setEditName} onDescriptionChange={details.setEditDescription} onVisibilityChange={details.setEditVisibility}
            onCapacityChange={details.setEditCapacity} onSave={() => void details.updateRoom()} onCancel={() => details.setEditing(false)} />}
          {details.isHost && <RoomInvitations invites={details.invites} busy={details.busy} onRevoke={(id) => void details.revokeInvite(id)} />}
          <RoomMembers members={details.members} authenticated={Boolean(accessToken)} />
          {details.confirmDelete && <RoomDeleteDialog roomName={details.room.name} busy={details.busy} onConfirm={() => void details.deleteRoom()} onCancel={() => details.setConfirmDelete(false)} />}
        </>}
      </section>
    </main>
  );
}
