export type RoomPlaybackState = {
  roomId: string;
  trackId: string | null;
  status: "PLAYING" | "PAUSED" | "STOPPED";
  positionMs: number;
  anchorAt: string;
  playbackRate: number;
  version: number;
  serverNow?: number;
};

export type RoomMusicQueueItem = {
  id: string;
  position: number;
  track: {
    id: string;
    title: string;
    artist: string | null;
    provider: string;
    providerTrackId: string | null;
    durationMs: number;
  };
};

export type RoomChatMessage = {
  id: string;
  roomId: string;
  userId: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    profile: { displayName: string | null; avatarUrl: string | null } | null;
  };
};
