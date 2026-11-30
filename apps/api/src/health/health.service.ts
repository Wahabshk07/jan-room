import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { Pool } from 'pg';
import Redis from 'ioredis';

@Injectable()
export class HealthService implements OnModuleDestroy {
  private readonly postgres = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 2,
    connectionTimeoutMillis: 1500,
  });
  private readonly redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
    lazyConnect: true,
    connectTimeout: 1500,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null,
  });

  async checkDependencies() {
    const checks = await Promise.allSettled([
      this.postgres.query('SELECT 1'),
      this.redis.status === 'ready'
        ? this.redis.ping()
        : this.redis.connect().then(() => this.redis.ping()),
    ]);
    const postgres = checks[0].status === 'fulfilled' ? 'ok' : 'error';
    const redis = checks[1].status === 'fulfilled' ? 'ok' : 'error';
    return {
      status: postgres === 'ok' && redis === 'ok' ? 'ok' : 'error',
      dependencies: { postgres, redis },
      timestamp: new Date().toISOString(),
    };
  }

  async onModuleDestroy() {
    await this.postgres.end();
    if (this.redis.status === 'ready') await this.redis.quit();
    else this.redis.disconnect();
  }
}
