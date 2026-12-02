export type MusicProviderId = 'ROYALTY_FREE' | 'UPLOAD' | 'YOUTUBE' | 'SPOTIFY' | 'AUDIUS';

export interface ProviderTrack {
  provider: MusicProviderId;
  providerTrackId: string;
  title: string;
  artist: string | null;
  durationMs: number;
  artworkUrl: string | null;
  playbackKind: 'DIRECT_AUDIO' | 'EMBEDDED_PLAYER' | 'EXTERNAL_DEVICE';
}

export interface MusicProviderAdapter {
  readonly id: MusicProviderId;
  search(query: string, limit: number): Promise<ProviderTrack[]>;
  trending?(limit: number): Promise<ProviderTrack[]>;
  getTrack(providerTrackId: string): Promise<ProviderTrack | null>;
}
