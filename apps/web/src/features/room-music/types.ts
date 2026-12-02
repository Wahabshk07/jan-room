export type MusicTrack = {
  id: string;
  provider: string;
  providerTrackId: string | null;
  title: string;
  artist: string | null;
  durationMs: number;
  artworkUrl?: string | null;
  licenseName?: string | null;
  attribution?: string | null;
};

export type MusicQueueItem = {
  id: string;
  position: number;
  track: MusicTrack;
  score?: number;
  voteCount?: number;
  myVote?: number;
};

export type UploadTrackInput = {
  file: File;
  title: string;
  artist: string;
};
