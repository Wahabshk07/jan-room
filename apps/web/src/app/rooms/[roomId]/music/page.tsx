"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Disc3, ListMusic, Music2, Pause, Play, Plus, Search, Trash2, Upload, MessageCircle, Send, ThumbsUp, ThumbsDown } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { useAuth } from "@/components/auth-provider";
import { useRoomMusicSocket } from "@/hooks/use-room-music-socket";
import { YouTubeRoomPlayer } from "@/components/youtube-room-player";
import { authenticatedFetch } from "@/lib/auth-session";

type Track = {
  id: string; provider: string; providerTrackId: string | null;
  title: string; artist: string | null; durationMs: number; artworkUrl?: string | null;
  licenseName?: string | null; attribution?: string | null;
};
type QueueItem = { id: string; position: number; track: Track; score?: number; voteCount?: number; myVote?: number };

const API = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://api-production-7a4c9033.up.railway.app");

const SEARCH_CACHE_TTL = 30_000;
const searchCache = new Map<string, { expiresAt: number; tracks: Track[] }>();
const pendingSearches = new Map<string, Promise<Track[]>>();

export default function RoomMusicPage() {
  const { roomId } = useParams<{ roomId: string }>();
  const { accessToken, loading } = useAuth();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [chatDraft, setChatDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [licenseConfirmed, setLicenseConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { onlineCount, playing, error: liveError, playbackState, messages, sendMessage, sendPlayback, notifyTrackEnded, notifyQueueChanged } = useRoomMusicSocket(roomId, accessToken, !loading, setQueue);
  const currentTrack = queue.find(item => item.track.id === playbackState?.trackId)?.track;

  const request = useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    if (!accessToken) throw new Error("Please sign in to use the room music library.");
    const response = await authenticatedFetch(`${API}/api/v1/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${accessToken}`, ...(init.headers ?? {}) },
      credentials: "omit",
      cache: "no-store",
    }, accessToken);
    const body = await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.message ?? "The request could not be completed.");
    return body as T;
  }, [accessToken]);

  const fetchTracks = useCallback((search: string) => {
    if (!accessToken) return Promise.resolve([] as Track[]);
    const key = `${accessToken}:${search.trim().toLowerCase()}`;
    const cached = searchCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return Promise.resolve(cached.tracks);
    const pending = pendingSearches.get(key);
    if (pending) return pending;

    const requestPromise = request<Track[]>(`music/tracks?q=${encodeURIComponent(search)}&limit=50`)
      .then(result => {
        searchCache.set(key, { tracks: result, expiresAt: Date.now() + SEARCH_CACHE_TTL });
        if (searchCache.size > 100) searchCache.delete(searchCache.keys().next().value!);
        return result;
      })
      .finally(() => pendingSearches.delete(key));
    pendingSearches.set(key, requestPromise);
    return requestPromise;
  }, [accessToken, request]);

  const loadTracks = useCallback(async (search = debouncedQuery) => {
    try {
      setTracks(await fetchTracks(search));
      setError("");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load music."); }
  }, [debouncedQuery, fetchTracks]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (loading || !accessToken) return;
    let active = true;
    void fetchTracks(debouncedQuery).then(items => {
      if (active) { setTracks(items); setError(""); }
    }).catch((e: unknown) => {
      if (active) setError(e instanceof Error ? e.message : "Could not load music.");
    });
    return () => { active = false; };
  }, [accessToken, debouncedQuery, fetchTracks, loading]);

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !title.trim() || !licenseConfirmed) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", file);
      form.set("title", title);
      form.set("artist", artist);
      form.set("licenseConfirmed", "true");
      await request("music/uploads", { method: "POST", body: form });
      setFile(null); setTitle(""); setArtist(""); setLicenseConfirmed(false);
      const input = document.getElementById("audio-upload") as HTMLInputElement | null;
      if (input) input.value = "";
      searchCache.clear();
      await loadTracks(debouncedQuery);
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setBusy(false); }
  }

  async function add(trackId: string) {
    setBusy(true);
    try {
      const added = await request<QueueItem>(`rooms/${roomId}/queue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trackId }) });
      setQueue(current => [...current.filter(item => item.id !== added.id), added].sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || a.position - b.position));
      notifyQueueChanged();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add track."); }
    finally { setBusy(false); }
  }

  async function remove(itemId: string) {
    setBusy(true);
    try {
      await request(`rooms/${roomId}/queue/${itemId}`, { method: "DELETE" });
      setQueue(current => current.filter(item => item.id !== itemId));
      notifyQueueChanged();
    }
    catch (e) { setError(e instanceof Error ? e.message : "Could not remove track."); }
    finally { setBusy(false); }
  }

  async function vote(itemId: string, value: 1 | -1) {
    try {
      const updated = await request<QueueItem[]>(`rooms/${roomId}/queue/${itemId}/vote`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value }) });
      setQueue(updated);
      notifyQueueChanged();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not vote."); }
  }

  async function sendChat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = chatDraft.trim();
    if (!content) return;
    if (await sendMessage(content)) setChatDraft("");
    else setError("Could not send message. Check your room connection.");
  }

  async function playback(action: "PLAY" | "PAUSE" | "NEXT", trackId?: string) {
    setBusy(true);
    try {
      await sendPlayback(action, trackId);
    } finally { setBusy(false); }
  }


  return <main className="mx-auto min-h-screen max-w-[1400px] px-5 pb-16 sm:px-8 lg:px-12">
    <SiteHeader />
    <section className="mx-auto max-w-5xl py-10">
      <Link href={`/rooms/${roomId}`} className="inline-flex items-center gap-2 text-xs text-zinc-500 hover:text-white"><ArrowLeft size={14}/> Back to room</Link>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold tracking-[.18em] text-[#fe6603]">THE SOUNDTRACK</p><h1 className="mt-2 text-4xl font-semibold tracking-tight">Room music</h1><p className="mt-2 text-sm text-zinc-500">Find a track, add it to the queue, and listen together.</p></div>
        <span className="rounded-full border border-white/10 px-3 py-2 text-xs text-zinc-400"><Disc3 className="mr-2 inline" size={14}/>{queue.length} queued</span>
      </div>
      {(error || liveError) && <p role="alert" className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">{error || liveError}</p>}
      <p className="mt-3 text-xs text-zinc-500">{onlineCount} listening now</p>
      {currentTrack?.provider === "YOUTUBE" && playbackState && playbackState.status !== "STOPPED" && currentTrack.providerTrackId && <YouTubeRoomPlayer videoId={currentTrack.providerTrackId} status={playbackState.status} positionMs={playbackState.positionMs} anchorAt={playbackState.anchorAt} version={playbackState.version} serverNow={playbackState.serverNow} onEnded={notifyTrackEnded} />}
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 font-semibold"><Search size={16} className="text-orange-300"/> Music library</h2><span className="text-[10px] tracking-widest text-zinc-500">YOUTUBE · SPOTIFY · UPLOADS</span></div>
          <div className="relative mt-5"><Search size={15} className="absolute left-3 top-3.5 text-zinc-500"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tracks or artists" className="w-full rounded-xl border border-white/10 bg-black/20 py-3 pl-10 pr-4 text-sm outline-none focus:border-orange-400/50"/></div>
          <div className="mt-4 divide-y divide-white/[.07]">
            {tracks.map(track=><div key={track.id} className="flex items-center gap-3 py-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-orange-400/30 to-rose-950/70"><Music2 size={17}/></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{track.title}</p><p className="mt-1 truncate text-xs text-zinc-500">{track.artist || (track.provider==="UPLOAD"?"Your upload":"Royalty-free catalog")} · {track.provider.replace("_"," ")}</p></div>{track.provider === "SPOTIFY" ? <a href={`https://open.spotify.com/track/${track.providerTrackId}`} target="_blank" rel="noreferrer" className="rounded-full border border-white/10 px-3 py-2 text-xs text-emerald-300 hover:bg-white/5">Open Spotify</a> : <button disabled={busy} onClick={()=>void add(track.id)} aria-label={`Add ${track.title} to queue`} className="rounded-full border border-white/10 p-2 text-orange-300 hover:bg-white/5 disabled:opacity-40"><Plus size={16}/></button>}</div>)}
            {!tracks.length && <p className="py-8 text-center text-sm text-zinc-500">No tracks found yet. Upload music you have rights to use.</p>}
          </div>
        </section>
        <div className="space-y-6">
          <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="flex items-center gap-2 font-semibold"><ListMusic size={16} className="text-orange-300"/> Shared queue</h2>
            <div className="mt-4 divide-y divide-white/[.07]">
              {queue.map((item,index)=><div key={item.id} className="flex items-center gap-3 py-3"><span className="w-5 text-xs text-zinc-600">{index+1}</span><div className="min-w-0 flex-1"><p className="truncate text-sm">{item.track.title}</p><p className="mt-1 truncate text-xs text-zinc-500">{item.track.artist ?? item.track.provider}</p></div>{item.track.provider === "SPOTIFY" ? <a href={`https://open.spotify.com/track/${item.track.providerTrackId}`} target="_blank" rel="noreferrer" className="text-xs text-emerald-300">Open Spotify</a> : <button disabled={busy} onClick={()=>void playback(playbackState?.trackId === item.track.id && playing ? "PAUSE" : "PLAY", playbackState?.trackId === item.track.id ? undefined : item.track.id)} className="rounded-lg p-2 text-orange-300 hover:bg-white/5" aria-label={playbackState?.trackId === item.track.id && playing ? `Pause ${item.track.title}` : playbackState?.trackId === item.track.id ? `Resume ${item.track.title}` : `Play ${item.track.title}`}>{playbackState?.trackId === item.track.id && playing ? <Pause size={15}/> : <Play size={15}/>}</button>}<span className="text-xs tabular-nums text-zinc-400">{item.score ?? 0}</span><button disabled={busy} onClick={()=>void vote(item.id, item.myVote === 1 ? -1 : 1)} className={`rounded-lg p-2 ${item.myVote === 1 ? "text-orange-300" : "text-zinc-500 hover:text-orange-300"}`} aria-label={`Upvote ${item.track.title}`} aria-pressed={item.myVote === 1}><ThumbsUp size={14}/></button><button disabled={busy} onClick={()=>void vote(item.id, item.myVote === -1 ? 1 : -1)} className={`rounded-lg p-2 ${item.myVote === -1 ? "text-red-300" : "text-zinc-500 hover:text-red-300"}`} aria-label={`Downvote ${item.track.title}`} aria-pressed={item.myVote === -1}><ThumbsDown size={14}/></button><button disabled={busy} onClick={()=>void remove(item.id)} className="rounded-lg p-2 text-zinc-500 hover:text-red-300" aria-label={`Remove ${item.track.title}`}><Trash2 size={15}/></button></div>)}
              {!queue.length && <p className="py-8 text-center text-sm text-zinc-500">Your queue is empty.</p>}
            </div>
            <div className="mt-4 flex gap-2 border-t border-white/[.08] pt-4"><button disabled={busy||!queue.length} onClick={()=>void playback(playing?"PAUSE":"PLAY")} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#fe6603] px-4 py-3 text-sm font-semibold text-black disabled:opacity-40">{playing?<Pause size={15}/>:<Play size={15}/>} {playing?"Pause":"Play queue"}</button><button disabled={busy||!queue.length} onClick={()=>void playback("NEXT")} className="rounded-xl border border-white/10 px-4 text-sm hover:bg-white/5 disabled:opacity-40">Next</button></div>
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="flex items-center gap-2 font-semibold"><MessageCircle size={16} className="text-orange-300"/> Room chat</h2>
            <div aria-live="polite" className="mt-4 max-h-64 space-y-3 overflow-y-auto">
              {messages.map(message => <div key={message.id} className="rounded-xl bg-black/20 px-3 py-2">
                <div className="flex items-center justify-between gap-3"><span className="text-xs font-medium text-orange-200">{message.user.profile?.displayName || "Listener"}</span><time className="text-[10px] text-zinc-600">{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time></div>
                <p className="mt-1 break-words text-xs leading-5 text-zinc-300">{message.content}</p>
              </div>)}
              {!messages.length && <p className="py-4 text-center text-xs text-zinc-500">Say hello to everyone listening.</p>}
            </div>
            <form onSubmit={sendChat} className="mt-4 flex gap-2 border-t border-white/[.08] pt-4">
              <input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message…" aria-label="Chat message" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-xs outline-none focus:border-orange-400/50"/>
              <button disabled={!chatDraft.trim()} aria-label="Send message" className="rounded-xl bg-orange-400 px-3 text-black disabled:opacity-40"><Send size={15}/></button>
            </form>
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Upload size={16} className="text-orange-300"/> Upload your music</h2>
            <p className="mt-2 text-xs leading-5 text-zinc-500">MP3, WAV, FLAC or M4A · up to 25 MB. Only you can access your uploaded files in this phase.</p>
            <form onSubmit={upload} className="mt-4 space-y-3">
              <input value={title} onChange={e=>setTitle(e.target.value)} required maxLength={200} placeholder="Track title" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-orange-400/50"/>
              <input value={artist} onChange={e=>setArtist(e.target.value)} maxLength={200} placeholder="Artist (optional)" className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-orange-400/50"/>
              <input id="audio-upload" type="file" accept=".mp3,.wav,.flac,.m4a,audio/*" required onChange={(e:ChangeEvent<HTMLInputElement>)=>setFile(e.target.files?.[0]??null)} className="block w-full text-xs text-zinc-500 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:text-white"/>
              <label className="flex items-start gap-2 text-xs leading-5 text-zinc-400"><input type="checkbox" checked={licenseConfirmed} onChange={e=>setLicenseConfirmed(e.target.checked)} className="mt-1 accent-orange-500"/> I own this audio or have permission to upload and share it in Jam Room.</label>
              <button disabled={busy||!file||!licenseConfirmed||!title.trim()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-orange-400/30 bg-orange-400/10 px-4 py-3 text-sm font-medium text-orange-200 hover:bg-orange-400/15 disabled:opacity-40"><Upload size={15}/>{busy?"Working…":"Upload audio"}</button>
            </form>
          </section>
        </div>
      </div>
      <p className="mt-6 text-xs leading-5 text-zinc-600">YouTube plays in its official visible player. Spotify opens in Spotify and is not synchronized.</p>
    </section>
  </main>;
}
