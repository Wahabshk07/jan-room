import type { Room } from "@/lib/rooms-api";
export type RoomPageResult = { items: Room[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
export type RoomMember = { userId: string; displayName: string | null; role: "HOST" | "MEMBER"; avatarUrl: string | null; joinedAt: string };
export type RoomInvite = { id: string; expiresAt: string; maxUses: number | null; useCount: number; revokedAt: string | null; createdAt: string };
