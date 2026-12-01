import { Module } from '@nestjs/common';
import { SocialController } from './social.controller';
import { SocialService } from './social.service';
import { RedisRateLimiter } from './redis-rate-limiter.service';

@Module({
  controllers: [SocialController],
  providers: [SocialService, RedisRateLimiter],
  exports: [SocialService],
})
export class SocialModule {}
