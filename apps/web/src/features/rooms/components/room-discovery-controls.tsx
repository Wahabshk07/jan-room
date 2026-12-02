import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
type Props = { search: string; fetching: boolean; total: number; onSearchChange: (value: string) => void };
export function RoomDiscoveryControls({ search, fetching, total, onSearchChange }: Props) {
  return (
    <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div className="relative w-full max-w-[460px]">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search rooms" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search room names or a mood..." className="jr-input pl-11 pr-11" />
        {search && <button type="button" aria-label="Clear search" onClick={() => onSearchChange("")} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"><X size={14} /></button>}
      </div>
      <p className="text-[11px] text-muted-foreground">{fetching ? "Finding your frequency…" : total + " " + (total === 1 ? "room" : "rooms") + " to explore"}</p>
    </div>
  );
}
