"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { refreshSession } from "@/lib/auth-session";
import { useRoomAudioPlayback } from "./use-room-audio-playback";

import type { RoomChatMessage, RoomMusicQueueItem, RoomPlaybackState } from "./room-music.types";
export type { RoomChatMessage, RoomMusicQueueItem, RoomPlaybackState } from "./room-music.types";
type JoinAck = { success: boolean; data?: { queue: RoomMusicQueueItem[]; playback: RoomPlaybackState; messages: RoomChatMessage[] } };
type CommandAck = { success: boolean; data?: RoomPlaybackState; error?: string };

function mergeChatMessages(current: RoomChatMessage[], incoming: RoomChatMessage[]) {
  const byId = new Map<string, RoomChatMessage>();
  for (const message of [...current, ...incoming]) byId.set(message.id, message);
  return [...byId.values()]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
    .slice(-100);
}

const API = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "development" ? "http://localhost:4000" : "https://api-production-7a4c9033.up.railway.app");

export function useRoomMusicSocket(roomId: string, accessToken: string | null, enabled: boolean, onQueue: (items: RoomMusicQueueItem[]) => void) {
  const socketRef = useRef<Socket | null>(null);
  const versionRef = useRef(0);
  const playbackRef = useRef<RoomPlaybackState | null>(null);
  const queueRef = useRef<RoomMusicQueueItem[]>([]);
  const [playbackState, setPlaybackState] = useState<RoomPlaybackState | null>(null);
  const publishQueue = useCallback((items: RoomMusicQueueItem[]) => { queueRef.current = items; onQueue(items); }, [onQueue]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [playing, setPlaying] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const { syncAudio } = useRoomAudioPlayback({
    roomId,
    accessToken,
    queueRef,
    socketRef,
    playbackRef,
    versionRef,
    onError: setError,
  });

  const sync = useCallback(
    async (state: RoomPlaybackState) => {
      if (state.version < versionRef.current) return;
      versionRef.current = state.version;
      playbackRef.current = state;
      setPlaybackState(state);
      setPlaying(state.status === "PLAYING");
      await syncAudio(state);
    },
    [syncAudio],
  );

  useEffect(() => {
    // This is an intentional identity-boundary reset: stale room data must not
    // render for the next room or user while the replacement socket is connecting.
    versionRef.current = 0;
    playbackRef.current = null;
    queueRef.current = [];
    /* eslint-disable react-hooks/set-state-in-effect */
    setPlaybackState(null);
    setPlaying(false);
    setMessages([]);
    setOnlineCount(0);
    setConnected(false);
    setError("");
    publishQueue([]);
    /* eslint-enable react-hooks/set-state-in-effect */

    if (!enabled || !accessToken) return;
    const socket = io(API + "/music", { auth: { token: accessToken }, transports: ["websocket", "polling"] });
    socketRef.current = socket;
    socket.on("connect", () => {
      if (socketRef.current !== socket) return;
      setConnected(true);
      setError("");
      socket.emit("room:join", { roomId }, (ack: JoinAck) => {
        if (socketRef.current !== socket) return;
        if (!ack?.success || !ack.data) {
          setError("You do not have access to this room's live session.");
          return;
        }
        publishQueue(ack.data.queue);
        setMessages(current => mergeChatMessages(current, ack.data!.messages ?? []));
        void sync(ack.data.playback);
      });
    });
    let renewingSocket = false;
    const renewSocketAuth = async (reconnectAfterRefresh = false) => {
      if (renewingSocket) return;
      renewingSocket = true;
      try {
        const session = await refreshSession();
        if (!session) {
          if (socketRef.current === socket) setError("Your session has expired. Please sign in again.");
          return;
        }
        if (socketRef.current !== socket) return;
        // Socket.IO reuses the auth payload on every connection attempt. Updating
        // it here prevents an expired token from causing an endless reconnect loop.
        socket.auth = { token: session.accessToken };
        setError("");
        if (reconnectAfterRefresh && !socket.connected) socket.connect();
      } catch {
        if (socketRef.current === socket) {
          setError("Session refresh is temporarily unavailable. The live room will retry when the connection returns.");
        }
      } finally {
        renewingSocket = false;
      }
    };
    socket.on("disconnect", (reason) => {
      if (socketRef.current !== socket) return;
      setConnected(false);
      if (reason === "io server disconnect") void renewSocketAuth(true);
    });
    socket.on("connect_error", (cause) => {
      if (socketRef.current !== socket) return;
      setConnected(false);
      setError("Live connection interrupted. Reconnecting…");
      if (/auth|token|unauthor/i.test(cause.message)) void renewSocketAuth(false);
    });
    socket.on("queue:state", (items: RoomMusicQueueItem[]) => {
      if (socketRef.current === socket) publishQueue(items);
    });
    socket.on("chat:message", (message: RoomChatMessage) => {
      if (socketRef.current === socket) setMessages(current => mergeChatMessages(current, [message]));
    });
    socket.on("playback:state", (state: RoomPlaybackState) => {
      if (socketRef.current === socket) void sync(state);
    });
    socket.on("room:presence", (presence: { onlineCount: number }) => {
      if (socketRef.current === socket) setOnlineCount(presence.onlineCount);
    });
    return () => {
      socket.disconnect();
      if (socketRef.current === socket) socketRef.current = null;
    };
  }, [accessToken, enabled, publishQueue, roomId, sync]);


  const sendPlayback = useCallback((action: "PLAY" | "PAUSE" | "NEXT", trackId?: string) => {
    return new Promise<boolean>((resolve) => {
      const socket = socketRef.current;
      if (!socket?.connected) { setError("The live room connection is not ready."); resolve(false); return; }
      socket.emit("playback:command", { roomId, command: { action, expectedVersion: versionRef.current, ...(trackId ? { trackId } : {}) } },
        (ack: CommandAck) => {
          if (socketRef.current !== socket) { resolve(false); return; }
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
    socket.emit("chat:send", { roomId, content }, (ack: { success?: boolean }) => {
      resolve(socketRef.current === socket && Boolean(ack?.success));
    });
  }), [roomId]);

  const notifyQueueChanged = useCallback(() => {
    socketRef.current?.emit("queue:changed", { roomId });
  }, [roomId]);

  return { onlineCount, playing, connected, error, playbackState, messages, sendMessage, sendPlayback, notifyTrackEnded, notifyQueueChanged };
}
