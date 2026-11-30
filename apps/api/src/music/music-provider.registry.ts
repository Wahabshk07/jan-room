import { Injectable, OnModuleInit } from '@nestjs/common';
import { MusicProviderAdapter, MusicProviderId } from './music-provider.interface';

@Injectable()
export class MusicProviderRegistry implements OnModuleInit {
  private readonly adapters = new Map<MusicProviderId, MusicProviderAdapter>();

  constructor(private readonly registeredAdapters: MusicProviderAdapter[]) {}

  onModuleInit() {
    for (const adapter of this.registeredAdapters) {
      if (this.adapters.has(adapter.id)) throw new Error(`Duplicate music provider adapter: ${adapter.id}`);
      this.adapters.set(adapter.id, adapter);
    }
  }

  get(id: MusicProviderId): MusicProviderAdapter | undefined {
    return this.adapters.get(id);
  }

  list(): MusicProviderId[] {
    return [...this.adapters.keys()];
  }
}
