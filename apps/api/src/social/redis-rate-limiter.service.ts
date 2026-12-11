import { Injectable, OnModuleDestroy, ServiceUnavailableException, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const INCREMENT_WITH_TTL = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
return count
`;

@Injectable()
export class RedisRateLimiter implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'), {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
  }

  async consume(key: string, limit: number, windowMs: number) {
    let count: number;
    try {
      count = Number(await this.redis.eval(INCREMENT_WITH_TTL, 1, `orpheo:limit:${key}`, windowMs));
    } catch {
      throw new ServiceUnavailableException('Rate limiting is temporarily unavailable');
    }
    if (count > limit) throw new HttpException('Too many requests. Please slow down.', HttpStatus.TOO_MANY_REQUESTS);
  }

  async onModuleDestroy() {
    if (this.redis.status === 'ready') await this.redis.quit();
    else this.redis.disconnect();
  }
}
