"use client";

import { useCallback, useEffect, useState } from "react";
import type { MusicTrack, UploadTrackInput } from "../types";
import { clearMusicSearchCache } from "../services/music-api";

type Request = <T>(path: string, init?: RequestInit) => Promise<T>;
type Options = {
  accessToken: string | null;
  loading: boolean;
  request: Request;
  fetchTracks: (search: string) => Promise<MusicTrack[]>;
  setError: (value: string) => void;
  setBusy: (value: boolean) => void;
};

export function useMusicLibrary({
  accessToken,
  loading,
  request,
  fetchTracks,
  setError,
  setBusy,
}: Options) {
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const loadTracks = useCallback(
    async (search = debouncedQuery) => {
      try {
        setTracks(await fetchTracks(search));
        setError("");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load music.");
      }
    },
    [debouncedQuery, fetchTracks, setError],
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
  }, [accessToken, debouncedQuery, fetchTracks, loading, setError]);

  const uploadTrack = useCallback(
    async (input: UploadTrackInput): Promise<boolean> => {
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
    },
    [debouncedQuery, loadTracks, request, setBusy, setError],
  );

  return { tracks, query, setQuery, uploadTrack };
}
