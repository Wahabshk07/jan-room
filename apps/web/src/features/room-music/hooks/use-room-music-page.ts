"use client";

import { useMemo, useState } from "react";
import { useRoomMusicSocket } from "@/hooks/use-room-music-socket";
import type { MusicQueueItem } from "../types";
import { createMusicApiClient } from "../services/music-api";
import { useMusicLibrary } from "./use-music-library";
import { useRoomQueue } from "./use-room-queue";

export function useRoomMusicPage(
  roomId: string,
  accessToken: string | null,
  loading: boolean,
) {
  const [queue, setQueue] = useState<MusicQueueItem[]>([]);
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

  const library = useMusicLibrary({
    accessToken,
    loading,
    request,
    fetchTracks,
    setError,
    setBusy,
  });
  const queueActions = useRoomQueue({
    roomId,
    request,
    setQueue,
    notifyQueueChanged,
    setError,
    setBusy,
  });

  const currentTrack = queue.find(
    (item) => item.track.id === playbackState?.trackId,
  )?.track;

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
    ...library,
    ...queueActions,
    queue,
    busy,
    error,
    liveError,
    onlineCount,
    playing,
    playbackState,
    messages,
    currentTrack,
    notifyTrackEnded,
    controlPlayback,
    sendRoomMessage,
  };
}
