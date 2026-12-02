import { MusicService } from './music.service';

describe('MusicService Audius-first search', () => {
  function createService(audius: jest.Mock, youtube: jest.Mock) {
    const prisma = { musicTrack: { findMany: jest.fn().mockResolvedValue([]), upsert: jest.fn(async ({ create }: { create: unknown }) => create) } };
    const registry = { get: jest.fn((id: string) => id === 'AUDIUS' ? { search: audius } : id === 'YOUTUBE' ? { search: youtube } : undefined) };
    return new MusicService(prisma as never, {} as never, registry as never, {} as never);
  }
  beforeEach(() => {
    (MusicService as unknown as { negativeSearchCache: Map<string, number> }).negativeSearchCache.clear();
    (MusicService as unknown as { catalogSeedStartedAt: number }).catalogSeedStartedAt = 0;
    (MusicService as unknown as { catalogSeedTask: Promise<void> | null }).catalogSeedTask = null;
  });

  it('does not call providers when the local catalog already has a match', async () => {
    const audius = jest.fn();
    const youtube = jest.fn();
    const prisma = { musicTrack: { findMany: jest.fn().mockResolvedValue([{ id: 'cached-track' }]) } };
    const registry = { get: jest.fn((id: string) => id === 'AUDIUS' ? { search: audius } : id === 'YOUTUBE' ? { search: youtube } : undefined) };
    const service = new MusicService(prisma as never, {} as never, registry as never, {} as never);
    await expect(service.search({ q: 'cached song', limit: 10 }, 'user-id')).resolves.toEqual([{ id: 'cached-track' }]);
    expect(audius).not.toHaveBeenCalled();
    expect(youtube).not.toHaveBeenCalled();
  });

  it('does not call providers again for a recently empty search', async () => {
    const audius = jest.fn().mockResolvedValue([]);
    const youtube = jest.fn().mockResolvedValue([]);
    const service = createService(audius, youtube);
    await service.search({ q: 'no results', limit: 10 }, 'user-id');
    await service.search({ q: 'no results', limit: 10 }, 'user-id');
    expect(audius).toHaveBeenCalledTimes(1);
    expect(youtube).toHaveBeenCalledTimes(1);
  });

  it('serves a shared Redis search hit without contacting either provider', async () => {
    const audius = jest.fn();
    const youtube = jest.fn();
    const prisma = { musicTrack: { findMany: jest.fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 'redis-track' }]) } };
    const registry = { get: jest.fn((id: string) => id === 'AUDIUS' ? { search: audius } : id === 'YOUTUBE' ? { search: youtube } : undefined) };
    const cache = { getSearchResult: jest.fn().mockResolvedValue(['redis-track']) };
    const service = new MusicService(prisma as never, {} as never, registry as never, {} as never, cache as never);

    await expect(service.search({ q: 'Redis Song', limit: 10 }, 'user-id')).resolves.toEqual([{ id: 'redis-track' }]);
    expect(cache.getSearchResult).toHaveBeenCalledWith('redis song', 10);
    expect(audius).not.toHaveBeenCalled();
    expect(youtube).not.toHaveBeenCalled();
  });

  it('does not call external providers for one-character queries', async () => {
    const audius = jest.fn();
    const youtube = jest.fn();
    const service = createService(audius, youtube);

    await service.search({ q: 'a', limit: 10 }, 'user-id');

    expect(audius).not.toHaveBeenCalled();
    expect(youtube).not.toHaveBeenCalled();
  });

  it('seeds a bounded Audius trending catalog when the database is empty', async () => {
    const tracks = [{ provider: 'AUDIUS', providerTrackId: 'trend-1', title: 'Trending', artist: 'Artist', durationMs: 10_000, artworkUrl: null }];
    const audius = Object.assign(jest.fn().mockResolvedValue([]), { trending: jest.fn().mockResolvedValue(tracks) });
    const prisma = { musicTrack: { count: jest.fn().mockResolvedValue(0), upsert: jest.fn().mockResolvedValue({ id: 'saved' }) } };
    const registry = { get: jest.fn((id: string) => id === 'AUDIUS' ? audius : undefined) };
    const cache = { isCatalogSeedFresh: jest.fn().mockResolvedValue(false), acquireLock: jest.fn().mockResolvedValue({ available: true, token: 'lock-token' }), markCatalogSeedFresh: jest.fn(), releaseLock: jest.fn() };
    const service = new MusicService(prisma as never, {} as never, registry as never, {} as never, cache as never);

    await service.preloadCatalog();

    expect(audius.trending).toHaveBeenCalledWith(30);
    expect(prisma.musicTrack.upsert).toHaveBeenCalledTimes(1);
    expect(cache.markCatalogSeedFresh).toHaveBeenCalledWith(6 * 60 * 60);
    expect(cache.releaseLock).toHaveBeenCalledWith('catalog-seed', 'lock-token');
  });

  it('waits for the initial Audius seed before returning an empty catalog page', async () => {
    const tracks = [{ provider: 'AUDIUS', providerTrackId: 'first-track', title: 'First Track', artist: 'Artist', durationMs: 20_000, artworkUrl: null }];
    const audius = Object.assign(jest.fn().mockResolvedValue([]), { trending: jest.fn().mockResolvedValue(tracks) });
    const prisma = { musicTrack: {
      findMany: jest.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: 'seeded-track' }]),
      count: jest.fn().mockResolvedValue(0),
      upsert: jest.fn().mockResolvedValue({ id: 'seeded-track' }),
    } };
    const registry = { get: jest.fn((id: string) => id === 'AUDIUS' ? audius : undefined) };
    const cache = { isCatalogSeedFresh: jest.fn().mockResolvedValue(false), acquireLock: jest.fn().mockResolvedValue({ available: true, token: 'seed-lock' }), markCatalogSeedFresh: jest.fn(), releaseLock: jest.fn() };
    const service = new MusicService(prisma as never, {} as never, registry as never, {} as never, cache as never);

    await expect(service.search({ q: '', limit: 20 }, 'user-id')).resolves.toEqual([{ id: 'seeded-track' }]);
    expect(audius.trending).toHaveBeenCalledWith(30);
    expect(prisma.musicTrack.findMany).toHaveBeenCalledTimes(2);
  });

  it('does not call YouTube when Audius returns tracks', async () => {
    const audius = jest.fn().mockResolvedValue([{ provider: 'AUDIUS', providerTrackId: 'a1', title: 'Song', artist: 'Artist', durationMs: 1000, artworkUrl: null }]);
    const youtube = jest.fn();
    await createService(audius, youtube).search({ q: 'song', limit: 10 }, 'user-id');
    expect(audius).toHaveBeenCalledWith('song', 10);
    expect(youtube).not.toHaveBeenCalled();
  });
  it('calls YouTube when Audius returns no usable results', async () => {
    const audius = jest.fn().mockResolvedValue([]);
    const youtube = jest.fn().mockResolvedValue([]);
    await createService(audius, youtube).search({ q: 'missing', limit: 10 }, 'user-id');
    expect(youtube).toHaveBeenCalledWith('missing', 10);
  });
  it('falls back to YouTube when Audius fails', async () => {
    const audius = jest.fn().mockRejectedValue(new Error('Audius timeout'));
    const youtube = jest.fn().mockResolvedValue([]);
    await createService(audius, youtube).search({ q: 'song', limit: 10 }, 'user-id');
    expect(youtube).toHaveBeenCalledTimes(1);
  });
});
