import { Injectable } from '@nestjs/common';
import { MusicProviderAdapter, ProviderTrack } from './music-provider.interface';

@Injectable()
export class UploadAdapter implements MusicProviderAdapter {
  readonly id = 'UPLOAD' as const;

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
