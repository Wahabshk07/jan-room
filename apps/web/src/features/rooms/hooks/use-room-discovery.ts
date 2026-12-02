"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Room, roomsRequest } from "@/lib/rooms-api";
import type { RoomPageResult } from "../types";

const PAGE_SIZE = 12;
export function useRoomDiscovery(accessToken: string | null) {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [fetching, setFetching] = useState(true);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setFetching(true);
      try {
        const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), search });
        const result = await roomsRequest<RoomPageResult>("?" + query.toString(), null, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setRooms(result.items);
        setTotal(result.pagination.total);
        setTotalPages(Math.max(1, result.pagination.totalPages));
        setError("");
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load rooms.");
      } finally {
        if (!controller.signal.aborted) setFetching(false);
      }
    }, 260);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [page, search, retryKey]);

  function updateSearch(value: string) { setPage(1); setSearch(value); }

  async function joinRoom(roomId: string) {
    if (!accessToken) { router.push("/login"); return; }
    setBusyId(roomId);
    setError("");
    try {
      await roomsRequest("/" + roomId + "/join", accessToken, { method: "POST" });
      router.push("/rooms/" + roomId);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not join room.");
    } finally { setBusyId(""); }
  }

  return { rooms, search, updateSearch, page, setPage, total, totalPages, busyId, error, fetching,
    retry: () => setRetryKey((value) => value + 1), joinRoom };
}
