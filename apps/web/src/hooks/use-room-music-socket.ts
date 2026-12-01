"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { authenticatedFetch, refreshSession } from "@/lib/auth-session";

export type RoomPlaybackState = {
  roomId: string; trackId: string | null; status: "PLAYING" | "PAUSED" | "STOPPED";
  positionMs: number; anchorAt: string; playbackRate: number; version: number; serverNow?: number;
};
export type RoomMusicQueueItem = { id: string; position: number; track: { id: string; title: string; artist: string | null; provider: string; providerTrackId: string | null; durationMs: number } };
export type RoomChatMessage = { id: string; roomId: string; userId: string; content: string; createdAt: string; user: { id: string; profile: { displayName: string | null; avatarUrl: string | null } | null } };
type JoinAck = { success: boolean; data?: { queue: RoomMusicQueueItem[]; playback: RoomPlaybackState; messages: RoomChatMessage[] } };
type CommandAck = { success: boolean; data?: RoomPlaybackState; error?: string };

const API = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://api-production-7a4c9033.up.railway.app");

export function useRoomMusicSocket(roomId: string, accessToken: string | null, enabled: boolean, onQueue: (items: RoomMusicQueueItem[]) => void) {
  const socketRef = useRef<Socket | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const trackRef = useRef<string | null>(null);
  const versionRef = useRef(0);
  const syncSequenceRef = useRef(0);
  const serverOffsetRef = useRef(0);
  const playbackRef = useRef<RoomPlaybackState | null>(null);
  const queueRef = useRef<RoomMusicQueueItem[]>([]);
  const [playbackState, setPlaybackState] = useState<RoomPlaybackState | null>(null);
  const publishQueue = useCallback((items: RoomMusicQueueItem[]) => { queueRef.current = items; onQueue(items); }, [onQueue]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [playing, setPlaying] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const sync = useCallback(async (state: RoomPlaybackState) => {
    if (state.version < versionRef.current) return;
    const syncSequence = ++syncSequenceRef.current;
    versionRef.current = state.version;
    playbackRef.current = state;
    setPlaybackState(state);
    if (typeof state.serverNow === 'number') serverOffsetRef.current = state.serverNow - Date.now();
    setPlaying(state.status === "PLAYING");
    if (!state.trackId || state.status === "STOPPED") {
      audioRef.current?.pause();
      if (audioRef.current) audioRef.current.currentTime = 0;
      trackRef.current = null;
      return;
    }
    const selected = queueRef.current.find(item => item.track.id === state.trackId)?.track;
    if (selected?.provider === "YOUTUBE") {
      audioRef.current?.pause();
      audioRef.current = null;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
      trackRef.current = state.trackId;
      return;
    }
    const position = Math.max(0, state.positionMs + (state.status === "PLAYING"
      ? (Date.now() + serverOffsetRef.current - new Date(state.anchorAt).getTime()) * state.playbackRate : 0)) / 1000;
    if (trackRef.current !== state.trackId || !audioRef.current) {
      const response = await authenticatedFetch(API + "/api/v1/rooms/" + roomId + "/music/tracks/" + state.trackId + "/audio", {
        cache: "no-store", credentials: "omit",
      }, accessToken);
      if (syncSequence !== syncSequenceRef.current || state.version < versionRef.current) return;
      if (!response.ok) {
        setError("This track does not have a direct audio asset or requires its provider's official player.");
        return;
      }
      const blob = await response.blob();
      if (syncSequence !== syncSequenceRef.current || state.version < versionRef.current) return;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = URL.createObjectURL(blob);
      audioRef.current = new Audio(audioUrlRef.current);
      trackRef.current = state.trackId;
      audioRef.current.onended = () => {
        const latest = playbackRef.current;
        if (!latest || latest.status !== "PLAYING" || latest.trackId !== trackRef.current) return;
        socketRef.current?.emit("playback:command", {
          roomId, command: { action: "NEXT", expectedVersion: latest.version },
        });
      };
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (Number.isFinite(position) && Math.abs(audio.currentTime - position) > 1.5) audio.currentTime = position;
    if (state.status === "PLAYING") {
      try { await audio.play(); } catch { setError("Browser playback was blocked. Press play to continue."); }
    } else {
      audio.pause();
    }
  }, [accessToken, roomId]);

  useEffect(() => {
    if (!enabled || !accessToken) return;
    versionRef.current = 0;
    const socket = io(API + "/music", { auth: { token: accessToken }, transports: ["websocket", "polling"] });
    socketRef.current = socket;
    socket.on("connect", () => {
      setConnected(true);
      socket.emit("room:join", { roomId }, (ack: JoinAck) => {
        if (!ack?.success || !ack.data) {
          setError("You do not have access to this room's live session.");
          return;
        }
        publishQueue(ack.data.queue);
        setMessages(ack.data.messages ?? []);
        void sync(ack.data.playback);
      });
    });
    let renewingSocket = false;
    const renewSocketAuth = async () => {
      if (renewingSocket) return;
      renewingSocket = true;
      try {
        const session = await refreshSession();
        if (!session) {
          setError("Your session has expired. Please sign in again.");
          return;
        }
        socket.auth = { token: session.accessToken };
        socket.disconnect();
        socket.connect();
        setError("");
      } catch {
        setError("Session refresh is temporarily unavailable. The live room will retry when the connection returns.");
      } finally {
        renewingSocket = false;
      }
    };
    socket.on("disconnect", (reason) => {
      setConnected(false);
      if (reason === "io server disconnect") void renewSocketAuth();
    });
    socket.on("connect_error", (cause) => {
      setConnected(false);
      setError("Live connection interrupted. Reconnecting…");
      if (/auth|token|unauthor/i.test(cause.message)) void renewSocketAuth();
    });
    socket.on("queue:state", publishQueue);
    socket.on("chat:message", (message: RoomChatMessage) => setMessages(current => current.some(item => item.id === message.id) ? current : [...current, message].slice(-100)));
    socket.on("playback:state", (state: RoomPlaybackState) => { void sync(state); });
    socket.on("room:presence", (presence: { onlineCount: number }) => setOnlineCount(presence.onlineCount));
    return () => {
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
      syncSequenceRef.current += 1;
      audioRef.current?.pause();
      audioRef.current = null;
      trackRef.current = null;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    };
  }, [accessToken, enabled, publishQueue, roomId, sync]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const state = playbackRef.current;
      const audio = audioRef.current;
      if (!state || state.status !== "PLAYING" || !audio) return;
      const expected = (state.positionMs + (Date.now() + serverOffsetRef.current - new Date(state.anchorAt).getTime()) * state.playbackRate) / 1000;
      const drift = expected - audio.currentTime;
      if (Number.isFinite(drift) && Math.abs(drift) > 0.4) {
        audio.currentTime += Math.sign(drift) * Math.min(Math.abs(drift), 0.25);
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  const sendPlayback = useCallback((action: "PLAY" | "PAUSE" | "NEXT", trackId?: string) => {
    return new Promise<boolean>((resolve) => {
      const socket = socketRef.current;
      if (!socket?.connected) { setError("The live room connection is not ready."); resolve(false); return; }
      socket.emit("playback:command", { roomId, command: { action, expectedVersion: versionRef.current, ...(trackId ? { trackId } : {}) } },
        (ack: CommandAck) => {
          if (!ack?.success || !ack.data) {
            if (ack?.data) void sync(ack.data);
            setError(ack?.error === "STALE_PLAYBACK_STATE"
              ? "Playback changed in another client. The latest state has been synchronized."
              : ack?.error ?? "Playback command failed.");
            resolve(false);
            return;
          }
          void sync(ack.data);
          resolve(true);
        },
      );
    });
  }, [roomId, sync]);

  const notifyTrackEnded = useCallback(() => {
    const latest = playbackRef.current;
    if (!latest || latest.status !== "PLAYING" || !latest.trackId) return;
    socketRef.current?.emit("playback:command", {
      roomId, command: { action: "NEXT", expectedVersion: latest.version },
    });
  }, [roomId]);

  const sendMessage = useCallback((content: string) => new Promise<boolean>(resolve => {
    const socket = socketRef.current;
    if (!socket?.connected || !content.trim()) { resolve(false); return; }
    socket.emit("chat:send", { roomId, content }, (ack: { success?: boolean }) => resolve(Boolean(ack?.success)));
  }), [roomId]);

  const notifyQueueChanged = useCallback(() => {
    socketRef.current?.emit("queue:changed", { roomId });
  }, [roomId]);

  return { onlineCount, playing, connected, error, playbackState, messages, sendMessage, sendPlayback, notifyTrackEnded, notifyQueueChanged };
}
