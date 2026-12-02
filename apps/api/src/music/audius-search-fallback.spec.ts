import { MusicService } from './music.service';

describe('MusicService Audius-first search', () => {
  const local = { id: 'local-track', provider: 'UPLOAD' };
  function createService(audius: jest.Mock, youtube: jest.Mock) {
    const prisma = { musicTrack: { findMany: jest.fn().mockResolvedValue([local]), upsert: jest.fn(async ({ create }: { create: unknown }) => create) } };
    const registry = { get: jest.fn((id: string) => id === 'AUDIUS' ? { search: audius } : id === 'YOUTUBE' ? { search: youtube } : undefined) };
    return new MusicService(prisma as never, {} as never, registry as never, {} as never);
  }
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
