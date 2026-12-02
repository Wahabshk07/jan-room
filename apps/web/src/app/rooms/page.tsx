"use client";
import Link from "next/link";
import { Plus } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { RoomCard } from "@/features/rooms/components/room-card";
import { RoomDiscoveryControls } from "@/features/rooms/components/room-discovery-controls";
import { RoomEmptyState, RoomLoadingState, RoomPagination } from "@/features/rooms/components/room-discovery-states";
import { useRoomDiscovery } from "@/features/rooms/hooks/use-room-discovery";

export default function RoomsPage() {
  const { accessToken, user, loading } = useAuth();
  const discovery = useRoomDiscovery(accessToken);
  return (
    <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-16 sm:px-8 lg:px-12">
      <SiteHeader />
      <section className="py-12 sm:py-16">
        <header className="flex flex-col justify-between gap-6 border-b border-border pb-9 sm:flex-row sm:items-end">
          <div>
            <p className="jr-eyebrow">The community is listening</p>
            <h1 className="jr-display mt-3 text-5xl sm:text-6xl">Explore rooms<span className="text-primary">.</span></h1>
            <p className="mt-4 max-w-xl text-[13px] leading-6 text-muted-foreground">Find a room that sounds like your kind of night, or start one and set the tone yourself.</p>
          </div>
          {!loading && user && <Link href="/rooms/new" className="jr-button-primary"><Plus size={16} /> Create a room</Link>}
        </header>
        <RoomDiscoveryControls search={discovery.search} fetching={discovery.fetching} total={discovery.total} onSearchChange={discovery.updateSearch} />
        {discovery.error && <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-[13px] text-destructive"><span>{discovery.error}</span><button type="button" onClick={discovery.retry} className="font-semibold underline underline-offset-4">Try again</button></div>}
        {discovery.fetching && !discovery.rooms.length ? <RoomLoadingState /> : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {discovery.rooms.map((room) => <RoomCard key={room.id} room={room} busy={discovery.busyId === room.id} onJoin={(id) => void discovery.joinRoom(id)} />)}
          </div>
        )}
        {!discovery.fetching && !discovery.error && !discovery.rooms.length && <RoomEmptyState search={discovery.search} authenticated={Boolean(user)} onRetry={discovery.retry} onClear={() => discovery.updateSearch("")} />}
        <RoomPagination page={discovery.page} totalPages={discovery.totalPages} total={discovery.total} fetching={discovery.fetching} onPageChange={discovery.setPage} />
      </section>
    </main>
  );
}
