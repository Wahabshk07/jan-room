import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const prisma = {
    user: { findUnique: jest.fn(), create: jest.fn(), findUniqueOrThrow: jest.fn() },
    authSession: { create: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn() },
  };
  const jwt = { signAsync: jest.fn().mockResolvedValue('access-token') };
  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(prisma as never, jwt as never);
  });

  it('rejects refresh when the cookie is missing', async () => {
    await expect(service.refresh()).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.authSession.findUnique).not.toHaveBeenCalled();
  });

  it('rejects refresh when the stored session does not exist', async () => {
    prisma.authSession.findUnique.mockResolvedValue(null);
    await expect(service.refresh('not-a-real-token')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects login for an unknown email without revealing account existence', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'missing@example.com', password: 'incorrect' }))
      .rejects.toThrow('Email or password is incorrect');
  });
});
