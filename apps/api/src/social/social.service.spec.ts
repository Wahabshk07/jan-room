import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SocialService } from './social.service';

describe('SocialService', () => {
  const prisma = {
    roomMember: { findUnique: jest.fn() },
    roomMessage: { create: jest.fn(), findMany: jest.fn() },
    roomQueueItem: { findFirst: jest.fn(), findMany: jest.fn() },
    roomQueueVote: { upsert: jest.fn(), groupBy: jest.fn(), findMany: jest.fn() },
  };
  let service: SocialService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new SocialService(prisma as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);
    prisma.roomMember.findUnique.mockResolvedValue({ role: 'MEMBER', user: { profile: null } });
  });

  it('rejects messages that are empty or too long', async () => {
    await expect(service.sendMessage('room', 'user', '   ')).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.sendMessage('room', 'user', 'x'.repeat(1001))).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.roomMessage.create).not.toHaveBeenCalled();
  });

  it('persists a trimmed message for a room member', async () => {
    prisma.roomMessage.create.mockResolvedValue({ id: 'message', content: 'hello' });
    await expect(service.sendMessage('room', 'user', ' hello ')).resolves.toMatchObject({ content: 'hello' });
  });

  it('rejects votes outside the up/down range', async () => {
    await expect(service.vote('room', 'item', 'user', 0)).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.roomQueueVote.upsert).not.toHaveBeenCalled();
  });

  it('rejects voting on an item outside the requested room', async () => {
    prisma.roomQueueItem.findFirst.mockResolvedValue(null);
    await expect(service.vote('room', 'item', 'user', 1)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.roomQueueVote.upsert).not.toHaveBeenCalled();
  });
});
