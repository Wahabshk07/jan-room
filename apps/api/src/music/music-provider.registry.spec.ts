import { MusicProviderRegistry } from './music-provider.registry';
import { MusicProviderAdapter } from './music-provider.interface';

const adapter = (id: 'ROYALTY_FREE' | 'UPLOAD'): MusicProviderAdapter => ({
  id,
  search: async () => [],
  getTrack: async () => null,
});

describe('MusicProviderRegistry', () => {
  it('registers each adapter exactly once', () => {
    const registry = new MusicProviderRegistry([adapter('ROYALTY_FREE'), adapter('UPLOAD')]);
    registry.onModuleInit();
    expect(registry.list()).toEqual(['ROYALTY_FREE', 'UPLOAD']);
  });

  it('rejects duplicate provider identifiers', () => {
    const registry = new MusicProviderRegistry([adapter('UPLOAD'), adapter('UPLOAD')]);
    expect(() => registry.onModuleInit()).toThrow('Duplicate music provider adapter: UPLOAD');
  });
});
