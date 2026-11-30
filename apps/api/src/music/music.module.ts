import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { MusicController } from './music.controller';
import { MusicService } from './music.service';
import { MusicStorageService } from './music-storage.service';
import { MusicProviderRegistry } from './music-provider.registry';
import { RoyaltyFreeAdapter } from './royalty-free.adapter';
import { UploadAdapter } from './upload.adapter';
import { MusicGateway } from './music.gateway';

@Module({
  imports: [JwtModule.registerAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => ({ secret: config.getOrThrow<string>('JWT_ACCESS_SECRET') }),
  })],
  controllers: [MusicController],
  providers: [
    MusicService, MusicStorageService, MusicGateway, RoyaltyFreeAdapter, UploadAdapter,
    {
      provide: MusicProviderRegistry,
      useFactory: (royalty: RoyaltyFreeAdapter, upload: UploadAdapter) => new MusicProviderRegistry([royalty, upload]),
      inject: [RoyaltyFreeAdapter, UploadAdapter],
    },
  ],
  exports: [MusicService, MusicProviderRegistry],
})
export class MusicModule {}
