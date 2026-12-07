"use client";

import { useCallback, useEffect, useRef } from "react";
import type { MutableRefObject } from "react";
import type { Socket } from "socket.io-client";
import { authenticatedFetch } from "@/lib/auth-session";
import { getExpectedPlaybackPositionMs, getServerClockOffset } from "@/lib/room-playback";
import type { RoomMusicQueueItem, RoomPlaybackState } from "./room-music.types";

type Options = {
  roomId: string;
  accessToken: string | null;
  queueRef: MutableRefObject<RoomMusicQueueItem[]>;
  socketRef: MutableRefObject<Socket | null>;
  playbackRef: MutableRefObject<RoomPlaybackState | null>;
  versionRef: MutableRefObject<number>;
  onError: (message: string) => void;
};

function isStalePlaybackSync(sequence: number, version: number, latestSequence: number, latestVersion: number) {
  return sequence !== latestSequence || version < latestVersion;
}

const API =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:4000"
    : "https://api-production-7a4c9033.up.railway.app");

export function useRoomAudioPlayback({
  roomId,
  accessToken,
  queueRef,
  socketRef,
  playbackRef,
  versionRef,
  onError,
}: Options) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const trackRef = useRef<string | null>(null);
  const syncSequenceRef = useRef(0);
  const serverOffsetRef = useRef(0);

  const syncAudio = useCallback(
    async (state: RoomPlaybackState) => {
      if (state.version < versionRef.current) return;
      const syncSequence = ++syncSequenceRef.current;

      if (typeof state.serverNow === "number") {
        serverOffsetRef.current = getServerClockOffset(state.serverNow);
      }

      if (!state.trackId || state.status === "STOPPED") {
        audioRef.current?.pause();
        if (audioRef.current) audioRef.current.currentTime = 0;
        trackRef.current = null;
        return;
      }

      const selected = queueRef.current.find(
        (item) => item.track.id === state.trackId,
      )?.track;
      if (selected?.provider === "YOUTUBE") {
        audioRef.current?.pause();
        audioRef.current = null;
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
        trackRef.current = state.trackId;
        return;
      }

      const position =
        getExpectedPlaybackPositionMs(
          state,
          Date.now(),
          serverOffsetRef.current,
        ) / 1000;

      if (trackRef.current !== state.trackId || !audioRef.current) {
        const response = await authenticatedFetch(
          `${API}/api/v1/rooms/${roomId}/music/tracks/${state.trackId}/audio`,
          { cache: "no-store", credentials: "omit" },
          accessToken,
        );
        if (
          isStalePlaybackSync(syncSequence, state.version, syncSequenceRef.current, versionRef.current)
        ) {
          return;
        }
        if (!response.ok) {
          onError(
            "This track does not have a direct audio asset or requires its provider's official player.",
          );
          return;
        }

        const blob = await response.blob();
        if (
          syncSequence !== syncSequenceRef.current ||
          state.version < versionRef.current
        ) {
          return;
        }

        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = URL.createObjectURL(blob);
        audioRef.current = new Audio(audioUrlRef.current);
        trackRef.current = state.trackId;
        audioRef.current.onended = () => {
          const latest = playbackRef.current;
          if (
            !latest ||
            latest.status !== "PLAYING" ||
            latest.trackId !== trackRef.current
          ) {
            return;
          }
          socketRef.current?.emit("playback:command", {
            roomId,
            command: { action: "NEXT", expectedVersion: latest.version },
          });
        };
      }

      const audio = audioRef.current;
      if (!audio) return;
      if (Number.isFinite(position) && Math.abs(audio.currentTime - position) > 1.5) {
        audio.currentTime = position;
      }
      if (state.status === "PLAYING") {
        try {
          await audio.play();
          // A newer room snapshot may arrive while the browser is resolving play().
          // Never let that stale promise restart audio after a pause/track switch.
          if (isStalePlaybackSync(syncSequence, state.version, syncSequenceRef.current, versionRef.current)) {
            audio.pause();
          }
        } catch {
          if (!isStalePlaybackSync(syncSequence, state.version, syncSequenceRef.current, versionRef.current)) {
            onError("Browser playback was blocked. Press play to continue.");
          }
        }
      } else {
        audio.pause();
      }
    },
    [accessToken, onError, playbackRef, queueRef, roomId, socketRef, versionRef],
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      const state = playbackRef.current;
      const audio = audioRef.current;
      if (!state || state.status !== "PLAYING" || !audio) return;

      const expected =
        getExpectedPlaybackPositionMs(
          state,
          Date.now(),
          serverOffsetRef.current,
        ) / 1000;
      const drift = expected - audio.currentTime;
      if (Number.isFinite(drift) && Math.abs(drift) > 0.4) {
        audio.currentTime += Math.sign(drift) * Math.min(Math.abs(drift), 0.25);
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [playbackRef]);

  useEffect(
    () => () => {
      syncSequenceRef.current += 1;
      audioRef.current?.pause();
      audioRef.current = null;
      trackRef.current = null;
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    },
    [accessToken, roomId],
  );

  return { syncAudio };
}
