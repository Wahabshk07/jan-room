import { Search, X } from "lucide-react";
type Props = { search: string; fetching: boolean; total: number; onSearchChange: (value: string) => void };
export function RoomDiscoveryControls({ search, fetching, total, onSearchChange }: Props) {
  return (
    <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="relative w-full max-w-[460px]">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input aria-label="Search rooms" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search room names or a mood..." className="jr-input pl-11 pr-11" />
        {search && <button type="button" aria-label="Clear search" onClick={() => onSearchChange("")} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-zinc-500 hover:bg-white/10 hover:text-white"><X size={14} /></button>}
      </div>
      <p className="text-[11px] text-zinc-500">{fetching ? "Finding your frequency…" : total + " " + (total === 1 ? "room" : "rooms") + " to explore"}</p>
    </div>
  );
}
