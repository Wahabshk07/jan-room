"use client";

import { ListMusic, Pause, Play, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react";
import type { RoomPlaybackState } from "@/hooks/use-room-music-socket";
import type { MusicQueueItem } from "../types";

type PlaybackAction = "PLAY" | "PAUSE" | "NEXT";

type SharedQueuePanelProps = {
  queue: MusicQueueItem[];
  playing: boolean;
  busy: boolean;
  playbackState: RoomPlaybackState | null;
  onPlayback: (action: PlaybackAction, trackId?: string) => void;
  onVote: (itemId: string, value: 1 | -1) => void;
  onRemove: (itemId: string) => void;
};

export function SharedQueuePanel({
  queue,
  playing,
  busy,
  playbackState,
  onPlayback,
  onVote,
  onRemove,
}: SharedQueuePanelProps) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <ListMusic size={16} className="text-orange-300" /> Shared queue
      </h2>

      <div className="mt-4 divide-y divide-white/[.07]">
        {queue.map((item, index) => {
          const isCurrentTrack = playbackState?.trackId === item.track.id;
          const isPlaying = isCurrentTrack && playing;

          return (
            <div key={item.id} className="flex items-center gap-3 py-3">
              <span className="w-5 text-xs text-zinc-600">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{item.track.title}</p>
                <p className="mt-1 truncate text-xs text-zinc-500">
                  {item.track.artist ?? item.track.provider}
                </p>
              </div>

              {item.track.provider === "SPOTIFY" ? (
                <a
                  href={`https://open.spotify.com/track/${item.track.providerTrackId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-300"
                >
                  Open Spotify
                </a>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onPlayback(isPlaying ? "PAUSE" : "PLAY", isCurrentTrack ? undefined : item.track.id)}
                  className="rounded-lg p-2 text-orange-300 hover:bg-white/5"
                  aria-label={isPlaying ? `Pause ${item.track.title}` : isCurrentTrack ? `Resume ${item.track.title}` : `Play ${item.track.title}`}
                >
                  {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                </button>
              )}

              <span className="text-xs tabular-nums text-zinc-400">{item.score ?? 0}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => onVote(item.id, item.myVote === 1 ? -1 : 1)}
                className={`rounded-lg p-2 ${item.myVote === 1 ? "text-orange-300" : "text-zinc-500 hover:text-orange-300"}`}
                aria-label={`Upvote ${item.track.title}`}
                aria-pressed={item.myVote === 1}
              >
                <ThumbsUp size={14} />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onVote(item.id, item.myVote === -1 ? 1 : -1)}
                className={`rounded-lg p-2 ${item.myVote === -1 ? "text-red-300" : "text-zinc-500 hover:text-red-300"}`}
                aria-label={`Downvote ${item.track.title}`}
                aria-pressed={item.myVote === -1}
              >
                <ThumbsDown size={14} />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRemove(item.id)}
                className="rounded-lg p-2 text-zinc-500 hover:text-red-300"
                aria-label={`Remove ${item.track.title}`}
              >
                <Trash2 size={15} />
              </button>
            </div>
          );
        })}
        {!queue.length && (
          <p className="py-8 text-center text-sm text-zinc-500">Your queue is empty.</p>
        )}
      </div>

      <div className="mt-4 flex gap-2 border-t border-white/[.08] pt-4">
        <button
          type="button"
          disabled={busy || !queue.length}
          onClick={() => onPlayback(playing ? "PAUSE" : "PLAY")}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#fe6603] px-4 py-3 text-sm font-semibold text-black disabled:opacity-40"
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing ? "Pause" : "Play queue"}
        </button>
        <button
          type="button"
          disabled={busy || !queue.length}
          onClick={() => onPlayback("NEXT")}
          className="rounded-xl border border-white/10 px-4 text-sm hover:bg-white/5 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </section>
  );
}
