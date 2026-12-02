import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MusicProviderAdapter, ProviderTrack } from './music-provider.interface';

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
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`YouTube search failed: ${response.status}`);
    const data = await response.json() as { items?: Array<{ id: { videoId: string }; snippet: { title: string; channelTitle: string; thumbnails?: { medium?: { url: string } } } }> };
    return (data.items ?? []).filter(item => item.id?.videoId).map(({ id, snippet }) => ({
      provider: this.id, providerTrackId: id.videoId, title: snippet.title,
      artist: snippet.channelTitle, durationMs: 0,
      artworkUrl: snippet.thumbnails?.medium?.url ?? null, playbackKind: 'EMBEDDED_PLAYER',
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
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Spotify search failed: ${response.status}`);
    const data = await response.json() as { tracks?: { items?: Array<{ id: string; name: string; duration_ms: number; artists: Array<{ name: string }>; album: { images?: Array<{ url: string }> } }> } };
    return (data.tracks?.items ?? []).map(track => ({
      provider: this.id, providerTrackId: track.id, title: track.name,
      artist: track.artists.map(artist => artist.name).join(', ') || null,
      durationMs: track.duration_ms, artworkUrl: track.album.images?.[0]?.url ?? null,
      playbackKind: 'EXTERNAL_DEVICE',
    }));
  }

  async getTrack(): Promise<ProviderTrack | null> { return null; }

  private async getToken(): Promise<string> {
    if (this.token && Date.now() < this.expiresAt) return this.token;
    const id = this.config.get<string>('SPOTIFY_CLIENT_ID');
    const secret = this.config.get<string>('SPOTIFY_CLIENT_SECRET');
    if (!id || !secret) return '';
    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Spotify authorization failed: ${response.status}`);
    const data = await response.json() as { access_token: string; expires_in: number };
    this.token = data.access_token;
    this.expiresAt = Date.now() + Math.max(0, data.expires_in - 60) * 1000;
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
    const response = await fetch(url, { headers: { 'x-api-key': apiKey }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('Audius search failed: ' + response.status);
    const payload = await response.json() as { data?: Array<{ id: string; title: string; duration?: number; user?: { name?: string }; artwork?: { '150x150'?: string; '480x480'?: string; '1000x1000'?: string } }> };
    return (payload.data ?? []).filter(track => track.id && track.title).map(track => ({ provider: this.id, providerTrackId: track.id, title: track.title, artist: track.user?.name ?? null, durationMs: Math.max(0, Math.round((track.duration ?? 0) * 1000)), artworkUrl: track.artwork?.['480x480'] ?? track.artwork?.['150x150'] ?? track.artwork?.['1000x1000'] ?? null, playbackKind: 'DIRECT_AUDIO' }));
  }
  async trending(limit: number): Promise<ProviderTrack[]> {
    const url = new URL('https://api.audius.co/v1/tracks/trending');
    url.search = new URLSearchParams({
      limit: String(Math.min(Math.max(limit, 1), 50)),
      time: 'week',
    }).toString();
    const apiKey = this.config.get<string>('AUDIUS_API_KEY');
    const response = await fetch(url, {
      ...(apiKey ? { headers: { 'x-api-key': apiKey } } : {}),
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) throw new Error('Audius trending request failed: ' + response.status);
    const payload = await response.json() as { data?: Array<{ id: string; title: string; duration?: number; user?: { name?: string }; artwork?: { '150x150'?: string; '480x480'?: string; '1000x1000'?: string } }> };
    return (payload.data ?? []).filter(track => track.id && track.title).map(track => ({
      provider: this.id, providerTrackId: track.id, title: track.title,
      artist: track.user?.name ?? null,
      durationMs: Math.max(0, Math.round((track.duration ?? 0) * 1000)),
      artworkUrl: track.artwork?.['480x480'] ?? track.artwork?.['150x150'] ?? track.artwork?.['1000x1000'] ?? null,
      playbackKind: 'DIRECT_AUDIO',
    }));
  }
  async getTrack(): Promise<ProviderTrack | null> { return null; }
}
