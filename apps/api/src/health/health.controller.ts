import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  liveness() {
    return { status: 'ok', service: 'jam-room-api', timestamp: new Date().toISOString() };
  }

  @Get('ready')
  async readiness() {
    const result = await this.healthService.checkDependencies();
    if (result.status !== 'ok') throw new ServiceUnavailableException(result);
    return result;
  }
}
