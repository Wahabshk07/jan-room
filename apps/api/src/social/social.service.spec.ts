import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SocialService } from './social.service';

describe('SocialService', () => {
  const prisma = {
    roomMember: { findUnique: jest.fn() },
    roomMessage: { create: jest.fn(), findMany: jest.fn() },
    roomQueueItem: { findFirst: jest.fn(), findMany: jest.fn() },
    roomQueueVote: { upsert: jest.fn(), groupBy: jest.fn(), findMany: jest.fn() },
    $transaction: jest.fn(),
  };
  let service: SocialService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((work: (tx: unknown) => unknown) => work({
      $queryRaw: jest.fn().mockResolvedValue([]),
      roomMember: { findUnique: prisma.roomMember.findUnique },
      roomQueueItem: { findFirst: prisma.roomQueueItem.findFirst },
      roomQueueVote: { upsert: prisma.roomQueueVote.upsert },
    }));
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

describe('SocialService stable message pagination', () => {
  it('uses the timestamp and id as a deterministic compound cursor', async () => {
    const service = new SocialService({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) },
      roomMessage: { findMany: jest.fn().mockResolvedValue([]) },
    } as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);

    await service.messages('room-id', 'user-id', '2026-12-01T10:00:00.000Z', '123e4567-e89b-42d3-a456-426614174000');

    expect(service['prisma'].roomMessage.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        roomId: 'room-id',
        OR: [
          { createdAt: { lt: new Date('2026-12-01T10:00:00.000Z') } },
          { createdAt: new Date('2026-12-01T10:00:00.000Z'), id: { lt: '123e4567-e89b-42d3-a456-426614174000' } },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 51,
    }));
  });

  it('returns a next cursor for the oldest item when another page exists', async () => {
    const timestamp = new Date('2026-12-01T10:00:00.000Z');
    const rows = Array.from({ length: 51 }, (_, index) => ({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      createdAt: new Date(timestamp.getTime() + index),
    }));
    const service = new SocialService({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) },
      roomMessage: { findMany: jest.fn().mockResolvedValue(rows) },
    } as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);

    const page = await service.messagePage('room-id', 'user-id');

    expect(page.items).toHaveLength(50);
    expect(page.hasMore).toBe(true);
    expect(page.nextCursor).toEqual({
      before: rows[49].createdAt.toISOString(),
      beforeId: rows[49].id,
    });
  });

  it('rejects a partial compound cursor rather than silently dropping a timestamp tie', async () => {
    const service = new SocialService({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) },
      roomMessage: { findMany: jest.fn() },
    } as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);

    await expect(service.messagePage('room-id', 'user-id', '2026-12-01T10:00:00.000Z'))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('supports forward catch-up cursors without gaps across equal timestamps', async () => {
    const timestamp = new Date('2026-12-01T10:00:00.000Z');
    const rows = Array.from({ length: 51 }, (_, index) => ({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      createdAt: timestamp,
    }));
    const findMany = jest.fn().mockResolvedValue(rows);
    const service = new SocialService({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) },
      roomMessage: { findMany },
    } as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);

    const page = await service.messagePage('room-id', 'user-id', undefined, undefined, timestamp.toISOString(), rows[0].id);

    expect(page.items).toHaveLength(50);
    expect(page.items[0].id).toBe(rows[0].id);
    expect(page.items[49].id).toBe(rows[49].id);
    expect(page.nextCursor).toEqual({ after: timestamp.toISOString(), afterId: rows[49].id });
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { roomId: 'room-id', OR: [
        { createdAt: { gt: timestamp } },
        { createdAt: timestamp, id: { gt: rows[0].id } },
      ] },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 51,
    }));
  });

  it('rejects mixed forward and backward cursors', async () => {
    const service = new SocialService({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) },
      roomMessage: { findMany: jest.fn() },
    } as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);
    await expect(service.messagePage('room-id', 'user-id', '2026-12-01T10:00:00.000Z', '123e4567-e89b-42d3-a456-426614174000', '2026-12-01T10:00:00.000Z', '123e4567-e89b-42d3-a456-426614174000'))
      .rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects malformed message ids in a compound cursor', async () => {
    const service = new SocialService({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) },
      roomMessage: { findMany: jest.fn() },
    } as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);

    await expect(service.messages('room-id', 'user-id', '2026-12-01T10:00:00.000Z', 'not-a-uuid'))
      .rejects.toBeInstanceOf(BadRequestException);
  });
});



  it('paginates equal-timestamp messages without gaps or duplicates across the cursor boundary', async () => {
    const timestamp = new Date('2026-12-01T10:00:00.000Z');
    const allRows = Array.from({ length: 51 }, (_, index) => ({
      id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
      createdAt: timestamp,
    })).reverse();
    const findMany = jest.fn()
      .mockResolvedValueOnce(allRows)
      .mockResolvedValueOnce([allRows[allRows.length - 1]]);
    const service = new SocialService({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) },
      roomMessage: { findMany },
    } as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);

    const first = await service.messagePage('room-id', 'user-id');
    expect(first.items).toHaveLength(50);
    expect(first.hasMore).toBe(true);
    expect(first.nextCursor).toEqual({
      before: timestamp.toISOString(),
      beforeId: '00000000-0000-4000-8000-000000000002',
    });

    const cursor = first.nextCursor as { before: string; beforeId: string };
    const second = await service.messagePage('room-id', 'user-id', cursor.before, cursor.beforeId);
    const combinedIds = [...second.items, ...first.items].map(message => message.id);

    expect(second.items).toHaveLength(1);
    expect(second.hasMore).toBe(false);
    expect(second.nextCursor).toBeNull();
    expect(new Set(combinedIds).size).toBe(51);
    expect(combinedIds).toEqual(Array.from({ length: 51 }, (_, index) =>
      `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    ));
    expect(findMany).toHaveBeenLastCalledWith(expect.objectContaining({
      where: {
        roomId: 'room-id',
        OR: [
          { createdAt: { lt: timestamp } },
          { createdAt: timestamp, id: { lt: '00000000-0000-4000-8000-000000000002' } },
        ],
      },
    }));
  });

describe('SocialService queue reorder concurrency', () => {
  it('rechecks host membership and swaps positions in a serializable transaction', async () => {
    const tx = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'HOST' }) },
      roomQueueItem: {
        findMany: jest.fn()
          .mockResolvedValueOnce([{ id: 'a', position: 0 }, { id: 'b', position: 1 }])
          .mockResolvedValueOnce([{ id: 'b', position: 0 }, { id: 'a', position: 1 }]),
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const prisma = {
      roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'HOST' }) },
      $transaction: jest.fn((work: (client: unknown) => unknown, options: unknown) => {
        expect(options).toEqual({ isolationLevel: 'Serializable' });
        return work(tx);
      }),
    };
    const service = new SocialService(prisma as never, { consume: jest.fn().mockResolvedValue(undefined) } as never);

    await service.moveQueueItem('room-id', 'b', 'host-id', 'UP');

    expect(tx.roomMember.findUnique).toHaveBeenCalledWith({
      where: { roomId_userId: { roomId: 'room-id', userId: 'host-id' } },
      select: { role: true },
    });
    expect(tx.roomQueueItem.update).toHaveBeenCalledTimes(3);
  });
});
