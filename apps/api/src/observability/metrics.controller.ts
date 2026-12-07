import { Controller, ForbiddenException, Get, Headers, Header } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'node:crypto';
import { MetricsService } from './metrics.service';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService, private readonly config: ConfigService) {}

  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  scrape(@Headers('authorization') authorization?: string) {
    const token = this.config.get<string>('METRICS_TOKEN');
    if (this.config.get('NODE_ENV') === 'production' || token) {
      const supplied = authorization?.replace(/^Bearer\s+/i, '') ?? '';
      if (!token || supplied.length !== token.length || !timingSafeEqual(Buffer.from(supplied), Buffer.from(token))) {
        throw new ForbiddenException();
      }
    }
    return this.metrics.render();
  }
}
