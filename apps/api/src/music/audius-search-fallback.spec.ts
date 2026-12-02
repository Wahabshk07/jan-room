import { MusicService } from './music.service';

describe('MusicService Audius-first search', () => {
  function createService(audius: jest.Mock, youtube: jest.Mock) {
    const prisma = { musicTrack: { findMany: jest.fn().mockResolvedValue([]), upsert: jest.fn(async ({ create }: { create: unknown }) => create) } };
    const registry = { get: jest.fn((id: string) => id === 'AUDIUS' ? { search: audius } : id === 'YOUTUBE' ? { search: youtube } : undefined) };
    return new MusicService(prisma as never, {} as never, registry as never, {} as never);
  }
  beforeEach(() => { (MusicService as unknown as { negativeSearchCache: Map<string, number> }).negativeSearchCache.clear(); });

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
