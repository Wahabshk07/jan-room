import { ConfigService } from '@nestjs/config';
import { SpotifyAdapter, YouTubeAdapter } from './external-music.adapters';

describe('external music adapters', () => {
  afterEach(() => jest.restoreAllMocks());

  it('returns embeddable YouTube videos using the official search API', async () => {
    const config = { get: () => 'youtube-key' } as unknown as ConfigService;
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true, json: async () => ({ items: [{ id: { videoId: 'video-1' }, snippet: { title: 'Live set', channelTitle: 'Artist' } }] }),
    } as unknown as Response);
    await expect(new YouTubeAdapter(config).search('live set', 20)).resolves.toMatchObject([
      { provider: 'YOUTUBE', providerTrackId: 'video-1', title: 'Live set', playbackKind: 'EMBEDDED_PLAYER' },
    ]);
    expect(fetch).toHaveBeenCalledWith(expect.objectContaining({ search: expect.stringContaining('videoEmbeddable=true') }), expect.anything());
  });

  it('skips YouTube cleanly when no API key is configured', async () => {
    const adapter = new YouTubeAdapter({ get: () => undefined } as unknown as ConfigService);
    await expect(adapter.search('anything', 10)).resolves.toEqual([]);
  });

  it('uses cached Spotify client-credentials tokens for catalog search', async () => {
    const config = { get: (key: string) => key === 'SPOTIFY_CLIENT_ID' ? 'client' : 'secret' } as unknown as ConfigService;
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ access_token: 'token', expires_in: 3600 }) } as unknown as Response)
      .mockResolvedValue({ ok: true, json: async () => ({ tracks: { items: [{ id: 'track-1', name: 'Song', duration_ms: 1200, artists: [{ name: 'Artist' }], album: { images: [] } }] } }) } as unknown as Response);
    const adapter = new SpotifyAdapter(config);
    await expect(adapter.search('song', 10)).resolves.toMatchObject([{ provider: 'SPOTIFY', providerTrackId: 'track-1' }]);
    await adapter.search('song', 10);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
