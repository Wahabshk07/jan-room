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
  serverNow?: number;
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


export type MusicProviderId = 'ROYALTY_FREE' | 'UPLOAD' | 'YOUTUBE' | 'SPOTIFY';
export type ProviderPlaybackKind = 'DIRECT_AUDIO' | 'EMBEDDED_PLAYER' | 'EXTERNAL_DEVICE';

export interface MusicTrackSummary {
  id: string;
  provider: MusicProviderId;
  title: string;
  artist: string | null;
  durationMs: number;
  artworkUrl: string | null;
  licenseName?: string | null;
  licenseUrl?: string | null;
  attribution?: string | null;
}

export interface RoomQueueItemSummary {
  id: string;
  roomId: string;
  track: MusicTrackSummary;
  position: number;
  addedById: string;
  createdAt: string;
}

export interface PlaybackCommand {
  action: 'PLAY' | 'PAUSE' | 'SEEK' | 'STOP' | 'NEXT';
  trackId?: string;
  positionMs?: number;
}
