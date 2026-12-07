import { MusicStorageService } from './music-storage.service';

describe('MusicStorageService storage key validation', () => {
  const storage = () => {
    const service = new MusicStorageService({ get: jest.fn() } as never);
    (service as unknown as { root: string }).root = '/tmp/jam-room-test';
    return service;
  };

  it.each(['../secret.mp3', 'folder/secret.mp3', 'folder\\\\secret.mp3', '..'])(
    'rejects unsafe storage key %s before opening a file',
    (key) => {
      expect(() => storage().open(key)).toThrow('Invalid storage key');
    },
  );

  it.each(['../secret.mp3', 'folder/secret.mp3', 'folder\\\\secret.mp3', '..'])(
    'ignores unsafe storage key %s during cleanup',
    async (key) => {
      await expect(storage().remove(key)).resolves.toBeUndefined();
    },
  );
});
