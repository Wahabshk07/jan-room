import { UnauthorizedException } from '@nestjs/common';
import { AccessTokenStrategy } from './access-token.strategy';

describe('AccessTokenStrategy session validation', () => {
  const config = { getOrThrow: jest.fn().mockReturnValue('test-secret') };

  it('accepts an active persisted session', async () => {
    const prisma = { authSession: { findFirst: jest.fn().mockResolvedValue({ id: 'session-id' }) } };
    const strategy = new AccessTokenStrategy(config as never, prisma as never);

    await expect(strategy.validate({ sub: 'user-id', sid: 'session-id', email: 'user@example.com' }))
      .resolves.toEqual({ userId: 'user-id', sessionId: 'session-id', email: 'user@example.com' });
    expect(prisma.authSession.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 'session-id', userId: 'user-id', revokedAt: null }),
    }));
  });

  it('rejects a revoked or missing session', async () => {
    const prisma = { authSession: { findFirst: jest.fn().mockResolvedValue(null) } };
    const strategy = new AccessTokenStrategy(config as never, prisma as never);

    await expect(strategy.validate({ sub: 'user-id', sid: 'session-id', email: 'user@example.com' }))
      .rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects tokens without a session id', async () => {
    const prisma = { authSession: { findFirst: jest.fn() } };
    const strategy = new AccessTokenStrategy(config as never, prisma as never);

    await expect(strategy.validate({ sub: 'user-id', sid: '', email: 'user@example.com' }))
      .rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.authSession.findFirst).not.toHaveBeenCalled();
  });
});
