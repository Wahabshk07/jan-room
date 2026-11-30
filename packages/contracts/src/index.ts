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

export interface RoomSummary {
  id: string;
  name: string;
  visibility: 'PUBLIC' | 'PRIVATE';
  hostUserId: string;
  memberCount: number;
}
