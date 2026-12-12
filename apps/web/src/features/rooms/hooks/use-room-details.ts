"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { roomsRequest, type Room } from "@/lib/rooms-api";
import type { RoomInvite, RoomMember } from "../types";

export function useRoomDetails(
  roomId: string,
  accessToken: string | null,
  authLoading: boolean,
) {
  const router = useRouter();
  const [room, setRoom] = useState<Room | null>(null);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [invites, setInvites] = useState<RoomInvite[]>([]);
  const [isHost, setIsHost] = useState(false);
  const [isMember, setIsMember] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editVisibility, setEditVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [editCapacity, setEditCapacity] = useState(20);
  const [inviteLink, setInviteLink] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingRoom, setLoadingRoom] = useState(true);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoadingRoom(true);
    try {
      const data = await roomsRequest<Room>("/" + roomId, accessToken, { signal });
      if (signal?.aborted) return;

      setRoom(data);
      setEditName(data.name);
      setEditDescription(data.description || "");
      setEditVisibility(data.visibility);
      setEditCapacity(data.capacity);

      if (!accessToken) {
        setIsMember(false);
        setIsHost(false);
        setMembers([]);
        setInvites([]);
      } else {
        const mine = await roomsRequest<Array<Room & { role: "HOST" | "MEMBER" }>>(
          "/mine",
          accessToken,
          { signal },
        );
        if (signal?.aborted) return;

        const membership = mine.find((item) => item.id === roomId);
        setIsMember(Boolean(membership));
        setIsHost(membership?.role === "HOST");

        if (!membership) {
          setMembers([]);
          setInvites([]);
        } else {
          const [roomMembers, roomInvites] = await Promise.all([
            roomsRequest<RoomMember[]>("/" + roomId + "/members", accessToken, { signal }),
            membership.role === "HOST"
              ? roomsRequest<RoomInvite[]>("/" + roomId + "/invites", accessToken, { signal })
              : Promise.resolve([] as RoomInvite[]),
          ]);
          if (signal?.aborted) return;
          setMembers(roomMembers);
          setInvites(roomInvites);
        }
      }
      setError("");
    } catch (cause) {
      if (signal?.aborted) return;
      setRoom(null);
      setError(cause instanceof Error ? cause.message : "Could not load room.");
    } finally {
      if (!signal?.aborted) setLoadingRoom(false);
    }
  }, [accessToken, roomId]);

  useEffect(() => {
    if (authLoading) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => void load(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [authLoading, load]);

  async function runAction(action: () => Promise<void>, fallback: string) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : fallback);
    } finally {
      setBusy(false);
    }
  }

  async function updateRoom() {
    if (!accessToken) return;
    await runAction(async () => {
      await roomsRequest("/" + roomId, accessToken, {
        method: "PATCH",
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim(),
          visibility: editVisibility,
          capacity: editCapacity,
        }),
      });
      setEditing(false);
      await load();
    }, "Could not update room.");
  }

  async function createInvite() {
    if (!accessToken) return;
    await runAction(async () => {
      const result = await roomsRequest<{ token: string }>(
        "/" + roomId + "/invites",
        accessToken,
        {
          method: "POST",
          body: JSON.stringify({ maxUses: 10, expiresInMinutes: 1440 }),
        },
      );
      const link = window.location.origin + "/invite/" + result.token;
      setInviteLink(link);
      try {
        await navigator.clipboard.writeText(link);
      } catch {
        setError("Invitation created. Copy the link below to share it.");
      }
      setInvites(await roomsRequest<RoomInvite[]>("/" + roomId + "/invites", accessToken));
    }, "Could not create invitation.");
  }

  async function revokeInvite(id: string) {
    if (!accessToken) return;
    await runAction(async () => {
      await roomsRequest("/" + roomId + "/invites/" + id, accessToken, { method: "DELETE" });
      setInvites((current) =>
        current.map((invite) =>
          invite.id === id ? { ...invite, revokedAt: new Date().toISOString() } : invite,
        ),
      );
    }, "Could not revoke invitation.");
  }

  async function joinRoom() {
    if (!accessToken) {
      router.push("/login");
      return;
    }
    await runAction(async () => {
      await roomsRequest("/" + roomId + "/join", accessToken, { method: "POST" });
      await load();
    }, "Could not join room.");
  }

  async function leaveRoom() {
    if (!accessToken) return;
    await runAction(async () => {
      await roomsRequest("/" + roomId + "/leave", accessToken, { method: "POST" });
      router.replace("/rooms");
    }, "Could not leave room.");
  }

  async function deleteRoom() {
    if (!accessToken) return;
    await runAction(async () => {
      await roomsRequest("/" + roomId, accessToken, { method: "DELETE" });
      router.replace("/rooms");
    }, "Could not delete room.");
  }

  return {
    room,
    members,
    invites,
    isHost,
    isMember,
    editing,
    setEditing,
    editName,
    setEditName,
    editDescription,
    setEditDescription,
    editVisibility,
    setEditVisibility,
    editCapacity,
    setEditCapacity,
    inviteLink,
    confirmDelete,
    setConfirmDelete,
    error,
    busy,
    loadingRoom,
    reload: () => void load(),
    updateRoom,
    createInvite,
    revokeInvite,
    joinRoom,
    leaveRoom,
    deleteRoom,
  };
}
