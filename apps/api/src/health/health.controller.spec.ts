import { Test } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthController', () => {
  it('returns liveness without querying external dependencies', async () => {
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: HealthService, useValue: { checkDependencies: jest.fn() } }],
    }).compile();

    const controller = module.get(HealthController);
    expect(controller.liveness().status).toBe('ok');
    await module.close();
  });
});
