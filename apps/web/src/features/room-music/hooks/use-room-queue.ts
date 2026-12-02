"use client";

import { useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";
import type { MusicQueueItem } from "../types";

type Request = <T>(path: string, init?: RequestInit) => Promise<T>;

type Options = {
  roomId: string;
  request: Request;
  setQueue: Dispatch<SetStateAction<MusicQueueItem[]>>;
  notifyQueueChanged: () => void;
  setError: (value: string) => void;
  setBusy: (value: boolean) => void;
};

export function useRoomQueue({
  roomId,
  request,
  setQueue,
  notifyQueueChanged,
  setError,
  setBusy,
}: Options) {
  const addTrack = useCallback(
    async (trackId: string) => {
      setBusy(true);
      try {
        const added = await request<MusicQueueItem>(
          `rooms/${roomId}/queue`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ trackId }),
          },
        );
        setQueue((current) =>
          [...current.filter((item) => item.id !== added.id), added].sort(
            (a, b) => (b.score ?? 0) - (a.score ?? 0) || a.position - b.position,
          ),
        );
        notifyQueueChanged();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not add track.");
      } finally {
        setBusy(false);
      }
    },
    [notifyQueueChanged, request, roomId, setBusy, setError, setQueue],
  );

  const removeTrack = useCallback(
    async (itemId: string) => {
      setBusy(true);
      try {
        await request(`rooms/${roomId}/queue/${itemId}`, {
          method: "DELETE",
        });
        setQueue((current) => current.filter((item) => item.id !== itemId));
        notifyQueueChanged();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not remove track.");
      } finally {
        setBusy(false);
      }
    },
    [notifyQueueChanged, request, roomId, setBusy, setError, setQueue],
  );

  const voteForTrack = useCallback(
    async (itemId: string, value: 1 | -1) => {
      try {
        const updated = await request<MusicQueueItem[]>(
          `rooms/${roomId}/queue/${itemId}/vote`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ value }),
          },
        );
        setQueue(updated);
        notifyQueueChanged();
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not vote.");
      }
    },
    [notifyQueueChanged, request, roomId, setError, setQueue],
  );

  return { addTrack, removeTrack, voteForTrack };
}
