import { ForbiddenException } from '@nestjs/common';
import { OperatorGuard } from './operator.guard';

describe('OperatorGuard', () => {
  const prisma = { user: { findUnique: jest.fn() } };
  const guard = new OperatorGuard(prisma as never);
  const context = () => ({ switchToHttp: () => ({ getRequest: () => ({ user: { userId: 'user-1' } }) }) }) as never;
  beforeEach(() => jest.clearAllMocks());

  it('rejects a listener', async () => {
    prisma.user.findUnique.mockResolvedValue({ status: 'ACTIVE', roles: ['LISTENER'] });
    await expect(guard.canActivate(context())).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows an operator', async () => {
    prisma.user.findUnique.mockResolvedValue({ status: 'ACTIVE', roles: ['LISTENER', 'OPERATOR'] });
    await expect(guard.canActivate(context())).resolves.toBe(true);
  });

  it('allows an admin', async () => {
    prisma.user.findUnique.mockResolvedValue({ status: 'ACTIVE', roles: ['ADMIN'] });
    await expect(guard.canActivate(context())).resolves.toBe(true);
  });
});
