import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MusicProviderAdapter, ProviderTrack } from './music-provider.interface';
import { fetchProviderJson } from './provider-http';

@Injectable()
export class YouTubeAdapter implements MusicProviderAdapter {
  readonly id = 'YOUTUBE' as const;
  constructor(private readonly config: ConfigService) {}

  async search(query: string, limit: number): Promise<ProviderTrack[]> {
    const key = this.config.get<string>('YOUTUBE_API_KEY');
    if (!key || !query.trim()) return [];
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.search = new URLSearchParams({
      key, part: 'snippet', type: 'video', videoEmbeddable: 'true',
      safeSearch: 'moderate', maxResults: String(Math.min(limit, 10)), q: query.trim(),
    }).toString();
    const data = await fetchProviderJson<{ items?: Array<{ id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string; thumbnails?: { medium?: { url: string } } } }> }>('YouTube', url);
    return (data.items ?? []).filter(item => item.id?.videoId && item.snippet?.title).map(item => ({
      provider: this.id, providerTrackId: item.id!.videoId!, title: item.snippet!.title!,
      artist: item.snippet!.channelTitle ?? null, durationMs: 0,
      artworkUrl: item.snippet!.thumbnails?.medium?.url ?? null, playbackKind: 'EMBEDDED_PLAYER',
    }));
  }

  async getTrack(): Promise<ProviderTrack | null> { return null; }
}

@Injectable()
export class SpotifyAdapter implements MusicProviderAdapter {
  readonly id = 'SPOTIFY' as const;
  private token = '';
  private expiresAt = 0;

  constructor(private readonly config: ConfigService) {}

  async search(query: string, limit: number): Promise<ProviderTrack[]> {
    if (!query.trim()) return [];
    const token = await this.getToken();
    if (!token) return [];
    const url = new URL('https://api.spotify.com/v1/search');
    url.search = new URLSearchParams({
      q: query.trim(), type: 'track', limit: String(Math.min(limit, 10)),
      market: this.config.get<string>('SPOTIFY_MARKET') ?? 'PK',
    }).toString();
    const data = await fetchProviderJson<{ tracks?: { items?: Array<{ id?: string; name?: string; duration_ms?: number; artists?: Array<{ name?: string }>; album?: { images?: Array<{ url: string }> } }> } }>('Spotify', url, { headers: { Authorization: `Bearer ${token}` } });
    return (data.tracks?.items ?? []).filter(track => track.id && track.name).map(track => ({
      provider: this.id, providerTrackId: track.id!, title: track.name!,
      artist: (track.artists ?? []).map(artist => artist.name).filter(Boolean).join(', ') || null,
      durationMs: Math.max(0, track.duration_ms ?? 0), artworkUrl: track.album?.images?.[0]?.url ?? null,
      playbackKind: 'EXTERNAL_DEVICE',
    }));
  }

  async getTrack(): Promise<ProviderTrack | null> { return null; }

  private async getToken(): Promise<string> {
    if (this.token && Date.now() < this.expiresAt) return this.token;
    const id = this.config.get<string>('SPOTIFY_CLIENT_ID');
    const secret = this.config.get<string>('SPOTIFY_CLIENT_SECRET');
    if (!id || !secret) return '';
    const data = await fetchProviderJson<{ access_token?: string; expires_in?: number }>('Spotify', 'https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    if (!data.access_token || !Number.isFinite(data.expires_in)) throw new Error('Spotify provider request failed (INVALID_RESPONSE)');
    this.token = data.access_token;
    this.expiresAt = Date.now() + Math.max(0, data.expires_in! - 60) * 1000;
    return this.token;
  }
}


@Injectable()
export class AudiusAdapter implements MusicProviderAdapter {
  readonly id = 'AUDIUS' as const;
  constructor(private readonly config: ConfigService) {}
  async search(query: string, limit: number): Promise<ProviderTrack[]> {
    const apiKey = this.config.get<string>('AUDIUS_API_KEY');
    if (!apiKey || !query.trim()) return [];
    const url = new URL('https://api.audius.co/v1/tracks/search');
    url.search = new URLSearchParams({ query: query.trim(), limit: String(Math.min(limit, 10)) }).toString();
    const payload = await fetchProviderJson<{ data?: Array<{ id?: string; title?: string; duration?: number; user?: { name?: string }; artwork?: { '150x150'?: string; '480x480'?: string; '1000x1000'?: string } }> }>('Audius', url, { headers: { 'x-api-key': apiKey } });
    return (payload.data ?? []).filter(track => track.id && track.title).map(track => ({ provider: this.id, providerTrackId: track.id!, title: track.title!, artist: track.user?.name ?? null, durationMs: Math.max(0, Math.round((track.duration ?? 0) * 1000)), artworkUrl: track.artwork?.['480x480'] ?? track.artwork?.['150x150'] ?? track.artwork?.['1000x1000'] ?? null, playbackKind: 'DIRECT_AUDIO' }));
  }
  async trending(limit: number): Promise<ProviderTrack[]> {
    const url = new URL('https://api.audius.co/v1/tracks/trending');
    url.search = new URLSearchParams({
      limit: String(Math.min(Math.max(limit, 1), 50)),
      time: 'week',
    }).toString();
    const apiKey = this.config.get<string>('AUDIUS_API_KEY');
    const payload = await fetchProviderJson<{ data?: Array<{ id?: string; title?: string; duration?: number; user?: { name?: string }; artwork?: { '150x150'?: string; '480x480'?: string; '1000x1000'?: string } }> }>('Audius', url, apiKey ? { headers: { 'x-api-key': apiKey } } : {}, 7000);
    return (payload.data ?? []).filter(track => track.id && track.title).map(track => ({
      provider: this.id, providerTrackId: track.id!, title: track.title!,
      artist: track.user?.name ?? null,
      durationMs: Math.max(0, Math.round((track.duration ?? 0) * 1000)),
      artworkUrl: track.artwork?.['480x480'] ?? track.artwork?.['150x150'] ?? track.artwork?.['1000x1000'] ?? null,
      playbackKind: 'DIRECT_AUDIO',
    }));
  }
  async getTrack(): Promise<ProviderTrack | null> { return null; }
}
