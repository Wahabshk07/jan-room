export type PlaybackStatus = 'PLAYING' | 'PAUSED' | 'STOPPED';

export interface PlaybackSnapshot {
  roomId: string;
  currentTrackId: string | null;
  status: PlaybackStatus;
  positionMs: number;
  anchorAt: number;
  playbackRate: number;
  version: number;
  updatedAt: string;
}

export interface SocketAck<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

export type RoomVisibility = 'PUBLIC' | 'PRIVATE';
export type RoomMemberRole = 'HOST' | 'MEMBER';

export interface RoomSummary {
  id: string;
  name: string;
  description: string | null;
  visibility: RoomVisibility;
  capacity: number;
  memberCount: number;
  createdAt: string;
  host: { id: string; displayName: string | null };
  isMember?: boolean;
  role?: RoomMemberRole | null;
}

export interface RoomMemberSummary {
  userId: string;
  displayName: string | null;
  avatarUrl: string | null;
  role: RoomMemberRole;
  joinedAt: string;
}

export interface RoomInviteCreated {
  token: string;
  expiresAt: string;
  maxUses: number | null;
}
