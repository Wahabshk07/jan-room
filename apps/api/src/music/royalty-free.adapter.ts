import { Injectable } from '@nestjs/common';
import { MusicProviderAdapter, ProviderTrack } from './music-provider.interface';

/**
 * Catalog-backed adapter. Tracks are supplied by the curated catalog in PostgreSQL;
 * this adapter intentionally does not scrape or assume a third-party license.
 */
@Injectable()
export class RoyaltyFreeAdapter implements MusicProviderAdapter {
  readonly id = 'ROYALTY_FREE' as const;

  async search(_query: string, _limit: number): Promise<ProviderTrack[]> {
    return [];
  }

  async getTrack(_providerTrackId: string): Promise<ProviderTrack | null> {
    return null;
  }
}
