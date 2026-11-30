import { Injectable } from '@nestjs/common';
import { MusicProviderAdapter, ProviderTrack } from './music-provider.interface';

/**
 * Catalog-backed adapter. Tracks are supplied by the curated catalog in PostgreSQL;
 * this adapter intentionally does not scrape or assume a third-party license.
 */
@Injectable()
export class RoyaltyFreeAdapter implements MusicProviderAdapter {
  readonly id = 'ROYALTY_FREE' as const;

  async search(query: string, limit: number): Promise<ProviderTrack[]> {
    // The catalog is populated from the curated database, not this provider stub.
    void query;
    void limit;
    return [];
  }

  async getTrack(providerTrackId: string): Promise<ProviderTrack | null> {
    // Resolve catalog records through MusicService/Prisma.
    void providerTrackId;
    return null;
  }
}
