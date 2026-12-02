import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MusicController } from './music.controller';
import { MusicService } from './music.service';
import { MusicStorageService } from './music-storage.service';
import { MusicProviderRegistry } from './music-provider.registry';
import { RoyaltyFreeAdapter } from './royalty-free.adapter';
import { UploadAdapter } from './upload.adapter';
import { SpotifyAdapter, YouTubeAdapter } from './external-music.adapters';
import { MusicGateway } from './music.gateway';
import { SocialModule } from '../social/social.module';

@Module({
  imports: [SocialModule, JwtModule.registerAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({ secret: config.getOrThrow<string>('JWT_ACCESS_SECRET') }),
  })],
  controllers: [MusicController],
  providers: [
    MusicService, MusicStorageService, MusicGateway, RoyaltyFreeAdapter, UploadAdapter, YouTubeAdapter, SpotifyAdapter,
    {
      provide: MusicProviderRegistry,
      useFactory: (royalty: RoyaltyFreeAdapter, upload: UploadAdapter, youtube: YouTubeAdapter, spotify: SpotifyAdapter) => new MusicProviderRegistry([royalty, upload, youtube, spotify]),
      inject: [RoyaltyFreeAdapter, UploadAdapter, YouTubeAdapter, SpotifyAdapter],
    },
  ],
  exports: [MusicService, MusicProviderRegistry],
})
export class MusicModule {}
