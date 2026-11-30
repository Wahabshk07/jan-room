import { Injectable } from '@nestjs/common';
import { MusicProviderAdapter, ProviderTrack } from './music-provider.interface';

@Injectable()
export class UploadAdapter implements MusicProviderAdapter {
  readonly id = 'UPLOAD' as const;

  async search(_query: string, _limit: number): Promise<ProviderTrack[]> {
    return [];
  }

  async getTrack(_providerTrackId: string): Promise<ProviderTrack | null> {
    return null;
  }
}
