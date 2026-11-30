import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MusicController } from './music.controller';
import { MusicService } from './music.service';
import { MusicStorageService } from './music-storage.service';
import { MusicProviderRegistry } from './music-provider.registry';
import { RoyaltyFreeAdapter } from './royalty-free.adapter';
import { UploadAdapter } from './upload.adapter';

@Module({
  imports: [JwtModule.registerAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({ secret: config.getOrThrow<string>('JWT_ACCESS_SECRET') }),
  })],
  controllers: [MusicController],
  providers: [
    MusicService, MusicStorageService, MusicProviderRegistry,
    RoyaltyFreeAdapter, UploadAdapter,
    { provide: 'MUSIC_PROVIDER_ADAPTERS', useFactory: (royalty: RoyaltyFreeAdapter, upload: UploadAdapter) => [royalty, upload], inject: [RoyaltyFreeAdapter, UploadAdapter] },
    { provide: MusicProviderRegistry, useFactory: (adapters: any[]) => new MusicProviderRegistry(adapters), inject: ['MUSIC_PROVIDER_ADAPTERS'] },
  ],
  exports: [MusicService, MusicProviderRegistry],
})
export class MusicModule {}
