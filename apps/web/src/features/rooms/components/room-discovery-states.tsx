import Link from "next/link";
import { Plus, Radio } from "lucide-react";
type Props = { search: string; authenticated: boolean; onRetry: () => void; onClear: () => void };
export function RoomLoadingState() {
  return <div aria-label="Loading rooms" className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {[0, 1, 2, 3, 4, 5].map((item) => <div key={item} className="jr-panel h-[245px] animate-pulse p-4"><div className="h-32 rounded-xl bg-white/[.06]" /><div className="mt-5 h-4 w-1/2 rounded bg-white/[.06]" /><div className="mt-3 h-3 w-1/3 rounded bg-white/[.04]" /></div>)}
  </div>;
}
export function RoomEmptyState({ search, authenticated, onClear }: Props) {
  return <div className="jr-panel mt-7 px-6 py-16 text-center">
    <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[.04] text-[#ff926d]"><Radio size={20} /></div>
    <h2 className="jr-display mt-5 text-3xl">{search ? "No rooms match that search." : "It’s quiet in here."}</h2>
    <p className="mt-2 text-[12px] text-zinc-500">{search ? "Try a different room name, or clear your search." : "Be the first to open a listening room."}</p>
    {search ? <button type="button" onClick={onClear} className="mt-5 text-xs font-semibold text-[#ff926d]">Clear search</button> : authenticated ? <Link href="/rooms/new" className="jr-button-primary mt-5">Create the first room <Plus size={14} /></Link> : null}
  </div>;
}
export function RoomPagination({ page, totalPages, total, fetching, onPageChange }: { page: number; totalPages: number; total: number; fetching: boolean; onPageChange: (page: number) => void }) {
  return <div className="mt-9 flex items-center justify-between border-t border-white/10 pt-5 text-[11px] text-zinc-500">
    <span>{total ? "Showing " + ((page - 1) * 12 + 1) + "–" + Math.min(page * 12, total) + " of " + total : " "}</span>
    <div className="flex items-center gap-2">
      <button type="button" disabled={page <= 1 || fetching} onClick={() => onPageChange(page - 1)} className="rounded-lg border border-white/10 px-3 py-2 hover:border-white/25 disabled:opacity-30">Previous</button>
      <span className="px-2 tabular-nums">{page} / {totalPages}</span>
      <button type="button" disabled={page >= totalPages || fetching} onClick={() => onPageChange(page + 1)} className="rounded-lg border border-white/10 px-3 py-2 hover:border-white/25 disabled:opacity-30">Next</button>
    </div>
  </div>;
}
