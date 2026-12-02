"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRoomMusicSocket } from "@/hooks/use-room-music-socket";
import { authenticatedFetch } from "@/lib/auth-session";
import type { MusicQueueItem, MusicTrack, UploadTrackInput } from "../types";
import { clearMusicSearchCache, createMusicApiClient } from "../services/music-api";

export function useRoomMusicPage(
  roomId: string,
  accessToken: string | null,
  loading: boolean,
) {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [queue, setQueue] = useState<MusicQueueItem[]>([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { request, fetchTracks } = useMemo(
    () => createMusicApiClient(accessToken),
    [accessToken],
  );

  const {
    onlineCount,
    playing,
    playbackState,
    messages,
    sendMessage,
    sendPlayback,
    notifyTrackEnded,
    notifyQueueChanged,
    error: liveError,
  } = useRoomMusicSocket(roomId, accessToken, !loading, setQueue);

  const currentTrack = queue.find(
    (item) => item.track.id === playbackState?.trackId,
  )?.track;

  const loadTracks = useCallback(
    async (search = debouncedQuery) => {
      try {
        setTracks(await fetchTracks(search));
        setError("");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load music.");
      }
    },
    [debouncedQuery, fetchTracks],
  );

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedQuery(query.trim()),
      350,
    );
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (loading || !accessToken) return;

    let active = true;
    void fetchTracks(debouncedQuery)
      .then((items) => {
        if (active) {
          setTracks(items);
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Could not load music.");
        }
      });

    return () => {
      active = false;
    };
  }, [accessToken, debouncedQuery, fetchTracks, loading]);

  async function uploadTrack(input: UploadTrackInput): Promise<boolean> {
    setBusy(true);
    try {
      const form = new FormData();
      form.set("file", input.file);
      form.set("title", input.title);
      form.set("artist", input.artist);
      form.set("licenseConfirmed", "true");
      await request("music/uploads", { method: "POST", body: form });
      clearMusicSearchCache();
      await loadTracks(debouncedQuery);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addTrack(trackId: string) {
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
  }

  async function removeTrack(itemId: string) {
    setBusy(true);
    try {
      await request(`rooms/${roomId}/queue/${itemId}`, { method: "DELETE" });
      setQueue((current) => current.filter((item) => item.id !== itemId));
      notifyQueueChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove track.");
    } finally {
      setBusy(false);
    }
  }

  async function voteForTrack(itemId: string, value: 1 | -1) {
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
  }

  async function controlPlayback(
    action: "PLAY" | "PAUSE" | "NEXT",
    trackId?: string,
  ) {
    setBusy(true);
    try {
      await sendPlayback(action, trackId);
    } finally {
      setBusy(false);
    }
  }

  async function sendRoomMessage(content: string): Promise<boolean> {
    const sent = await sendMessage(content);
    if (!sent) setError("Could not send message. Check your room connection.");
    return sent;
  }

  return {
    tracks,
    queue,
    query,
    setQuery,
    busy,
    error,
    liveError,
    onlineCount,
    playing,
    playbackState,
    messages,
    currentTrack,
    notifyTrackEnded,
    uploadTrack,
    addTrack,
    removeTrack,
    voteForTrack,
    controlPlayback,
    sendRoomMessage,
  };
}
