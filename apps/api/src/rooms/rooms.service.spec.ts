import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { RoomMemberRole, RoomVisibility } from '@prisma/client';
import { RoomsService } from './rooms.service';

describe('RoomsService authorization and room lifecycle', () => {
  const prisma = {
    room: { create: jest.fn(), findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn(), update: jest.fn(), updateMany: jest.fn(), delete: jest.fn() },
    roomMember: { findUnique: jest.fn(), create: jest.fn(), delete: jest.fn(), findMany: jest.fn() },
    roomInvite: { create: jest.fn(), findUnique: jest.fn(), updateMany: jest.fn() },
    $transaction: jest.fn(),
  };
  const service = new RoomsService(prisma as never);

  beforeEach(() => jest.clearAllMocks());

  it('creates a room with the creator as its host', async () => {
    const room = {
      id: 'room-1', name: 'Late night', description: null, visibility: RoomVisibility.PUBLIC,
      capacity: 20, createdAt: new Date(), updatedAt: new Date(),
      createdBy: { id: 'user-1', profile: { displayName: 'Host', avatarUrl: null } },
      _count: { members: 1 },
    };
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => (callback as (tx: typeof prisma) => unknown)({ room: { create: jest.fn().mockResolvedValue(room) } } as never));
    const result = await service.create('user-1', { name: ' Late night ' });
    expect(result.name).toBe('Late night');
    expect(result.memberCount).toBe(1);
  });

  it('hides private rooms from non-members', async () => {
    prisma.room.findUnique.mockResolvedValue({
      id: 'private-1', visibility: RoomVisibility.PRIVATE,
    });
    await expect(service.getById('private-1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects host-only actions for ordinary members', async () => {
    prisma.roomMember.findUnique.mockResolvedValue({ role: RoomMemberRole.MEMBER });
    await expect((service as unknown as { requireHost: (roomId: string, userId: string) => Promise<void> }).requireHost('r1', 'u2'))
      .rejects.toBeInstanceOf(ForbiddenException);
  });

  it('does not allow a host to leave their own room', async () => {
    prisma.$transaction.mockImplementation((callback: (tx: typeof prisma) => unknown) => (callback as (tx: typeof prisma) => unknown)({
      roomMember: { findUnique: jest.fn().mockResolvedValue({ id: 'm1', role: RoomMemberRole.HOST }) },
    } as never));
    await expect(service.leave('r1', 'u1')).rejects.toBeInstanceOf(ConflictException);
  });
});


describe('RoomsService leave concurrency', () => {
  it('uses a serializable transaction when decrementing room membership', async () => {
    const tx = {
      roomMember: {
        findUnique: jest.fn().mockResolvedValue({ id: 'member-id', role: RoomMemberRole.MEMBER }),
        delete: jest.fn().mockResolvedValue({}),
      },
      room: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
    };
    const prisma = {
      $transaction: jest.fn((work: (client: unknown) => unknown, options: unknown) => {
        expect(options).toEqual({ isolationLevel: 'Serializable' });
        return work(tx);
      }),
    };
    const service = new RoomsService(prisma as never);

    await expect(service.leave('room-id', 'user-id')).resolves.toEqual({ success: true });
    expect(tx.roomMember.delete).toHaveBeenCalledWith({ where: { id: 'member-id' } });
    expect(tx.room.updateMany).toHaveBeenCalledWith({
      where: { id: 'room-id', memberCount: { gt: 1 } },
      data: { memberCount: { decrement: 1 } },
    });
  });
});
