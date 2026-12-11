import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { createHash, randomUUID } from 'node:crypto';

const RELEASE_LOCK = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`;

@Injectable()
export class MusicCatalogCacheService implements OnModuleDestroy {
  private readonly redis: Redis;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'), {
      connectTimeout: 2_000,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: () => null,
    });
    this.redis.on('error', () => undefined);
  }

  private key(namespace: string, value: string): string {
    const digest = createHash('sha256').update(value).digest('hex');
    return `orpheo:music:${namespace}:${digest}`;
  }

  async getSearchResult(query: string, limit: number): Promise<string[] | null> {
    try {
      const value = await this.redis.get(this.key('search', `${limit}:${query}`));
      if (value === null) return null;
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) && parsed.every(item => typeof item === 'string') ? parsed : null;
    } catch {
      return null;
    }
  }

  async setSearchResult(query: string, limit: number, trackIds: string[], ttlSeconds: number): Promise<void> {
    try {
      await this.redis.set(
        this.key('search', `${limit}:${query}`),
        JSON.stringify(trackIds),
        'EX',
        ttlSeconds,
      );
    } catch {
      // Cache failures must never make music search unavailable.
    }
  }

  async acquireLock(name: string, ttlMs: number): Promise<{ available: boolean; token?: string }> {
    const token = randomUUID();
    try {
      const result = await this.redis.set(this.key('lock', name), token, 'PX', ttlMs, 'NX');
      return result === 'OK' ? { available: true, token } : { available: true };
    } catch {
      return { available: false };
    }
  }

  async releaseLock(name: string, token: string): Promise<void> {
    try {
      await this.redis.eval(RELEASE_LOCK, 1, this.key('lock', name), token);
    } catch {
      // The lock expires automatically if Redis is unavailable.
    }
  }

  async isCatalogSeedFresh(): Promise<boolean> {
    try {
      return (await this.redis.exists('orpheo:music:catalog-seeded')) > 0;
    } catch {
      return false;
    }
  }

  async markCatalogSeedFresh(ttlSeconds: number): Promise<void> {
    try {
      await this.redis.set('orpheo:music:catalog-seeded', '1', 'EX', ttlSeconds);
    } catch {
      // The in-process fallback in MusicService prevents repeated seed attempts.
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.redis.status === 'ready') await this.redis.quit();
    else this.redis.disconnect();
  }
}
