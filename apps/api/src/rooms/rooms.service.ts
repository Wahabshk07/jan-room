import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoomMemberRole, RoomVisibility } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { ListRoomsDto } from './dto/list-rooms.dto';
import { CreateInviteDto } from './dto/create-invite.dto';

const roomSelect = {
  id: true,
  name: true,
  description: true,
  visibility: true,
  capacity: true,
  createdAt: true,
  updatedAt: true,
  createdBy: { select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } } },
  _count: { select: { members: true } },
} satisfies Prisma.RoomSelect;

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  private hashInvite(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async serializable<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.prisma.$transaction(work, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        const retryable = error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034';
        if (!retryable || attempt === 2) throw error;
      }
    }
    throw new Error('Serializable transaction retry limit reached');
  }

  private async requireRoomMember(roomId: string, userId: string) {
    const membership = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      select: { role: true },
    });
    if (!membership) throw new NotFoundException('Room not found');
    return membership;
  }

  private async requireHost(roomId: string, userId: string) {
    const membership = await this.requireRoomMember(roomId, userId);
    if (membership.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can perform this action');
  }

  private presentRoom(room: Prisma.RoomGetPayload<{ select: typeof roomSelect }>) {
    return {
      id: room.id,
      name: room.name,
      description: room.description,
      visibility: room.visibility,
      capacity: room.capacity,
      memberCount: room._count.members,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
      host: {
        id: room.createdBy.id,
        displayName: room.createdBy.profile?.displayName ?? null,
        avatarUrl: room.createdBy.profile?.avatarUrl ?? null,
      },
    };
  }

  async create(userId: string, dto: CreateRoomDto) {
    const room = await this.prisma.$transaction(async (tx) => {
      const created = await tx.room.create({
        data: {
          name: dto.name.trim(),
          description: dto.description?.trim() || null,
          visibility: dto.visibility ?? RoomVisibility.PUBLIC,
          capacity: dto.capacity ?? 20,
          createdById: userId,
          members: { create: { userId, role: RoomMemberRole.HOST } },
        },
        select: roomSelect,
      });
      return created;
    });
    return this.presentRoom(room);
  }

  async listPublic(dto: ListRoomsDto) {
    const where: Prisma.RoomWhereInput = {
      visibility: RoomVisibility.PUBLIC,
      ...(dto.search?.trim() ? { name: { contains: dto.search.trim(), mode: 'insensitive' } } : {}),
    };
    const [rooms, total] = await this.prisma.$transaction([
      this.prisma.room.findMany({
        where,
        select: roomSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (dto.page - 1) * dto.limit,
        take: dto.limit,
      }),
      this.prisma.room.count({ where }),
    ]);
    return {
      items: rooms.map((room) => this.presentRoom(room)),
      pagination: { page: dto.page, limit: dto.limit, total, totalPages: Math.ceil(total / dto.limit) },
    };
  }

  async listMine(userId: string) {
    const memberships = await this.prisma.roomMember.findMany({
      where: { userId },
      orderBy: { joinedAt: 'desc' },
      select: { role: true, joinedAt: true, room: { select: roomSelect } },
    });
    return memberships.map(({ role, joinedAt, room }) => ({
      ...this.presentRoom(room),
      role,
      joinedAt,
    }));
  }

  async getById(roomId: string, userId?: string) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId }, select: roomSelect });
    if (!room || (room.visibility === RoomVisibility.PRIVATE && !userId)) throw new NotFoundException('Room not found');
    if (room.visibility === RoomVisibility.PRIVATE) await this.requireRoomMember(roomId, userId!);
    return this.presentRoom(room);
  }

  async update(roomId: string, userId: string, dto: UpdateRoomDto) {
    try {
      const updated = await this.serializable(async (tx) => {
        const host = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { role: true } });
        if (!host) throw new NotFoundException('Room not found');
        if (host.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can perform this action');
        if (dto.capacity !== undefined) {
          const capacityUpdate = await tx.room.updateMany({
            where: { id: roomId, memberCount: { lte: dto.capacity } },
            data: { capacity: dto.capacity },
          });
          if (capacityUpdate.count !== 1) {
            throw new ConflictException('Capacity cannot be lower than the current member count');
          }
        }
        return tx.room.update({
          where: { id: roomId },
          data: {
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(dto.description !== undefined ? { description: dto.description.trim() || null } : {}),
            ...(dto.visibility !== undefined ? { visibility: dto.visibility } : {}),
          },
          select: roomSelect,
        });
      });
      return this.presentRoom(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') throw new NotFoundException('Room not found');
      throw error;
    }
  }

  async delete(roomId: string, userId: string) {
    return this.serializable(async (tx) => {
      const host = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { role: true } });
      if (!host) throw new NotFoundException('Room not found');
      if (host.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can perform this action');
      await tx.room.delete({ where: { id: roomId } });
      return { success: true };
    });
  }

  async transferOwnership(roomId: string, userId: string, newHostId: string) {
    return this.serializable(async (tx) => {
      const host = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { role: true } });
      if (!host) throw new NotFoundException('Room not found');
      if (host.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can transfer ownership');
      const target = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId: newHostId } }, select: { id: true } });
      if (!target) throw new NotFoundException('The new host must already be a room member');
      if (newHostId === userId) return { success: true, hostId: userId };
      await tx.roomMember.update({ where: { roomId_userId: { roomId, userId } }, data: { role: RoomMemberRole.MEMBER } });
      await tx.roomMember.update({ where: { roomId_userId: { roomId, userId: newHostId } }, data: { role: RoomMemberRole.HOST } });
      await tx.room.update({ where: { id: roomId }, data: { createdById: newHostId } });
      return { success: true, hostId: newHostId };
    });
  }

  async removeMember(roomId: string, userId: string, memberUserId: string) {
    return this.serializable(async (tx) => {
      const host = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { role: true } });
      if (!host) throw new NotFoundException('Room not found');
      if (host.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can remove members');
      if (memberUserId === userId) throw new ConflictException('The host cannot remove themselves; transfer ownership or delete the room');
      const target = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId: memberUserId } }, select: { id: true, role: true } });
      if (!target) throw new NotFoundException('Room member not found');
      if (target.role === RoomMemberRole.HOST) throw new ConflictException('The room host cannot be removed');
      await tx.roomMember.delete({ where: { id: target.id } });
      const updated = await tx.room.updateMany({ where: { id: roomId, memberCount: { gt: 1 } }, data: { memberCount: { decrement: 1 } } });
      if (updated.count !== 1) throw new ConflictException('Room membership count is inconsistent');
      return { success: true };
    });
  }

  async joinPublic(roomId: string, userId: string) {
    try {
      return await this.serializable(async (tx) => {
        const room = await tx.room.findUnique({ where: { id: roomId }, select: { id: true, visibility: true, capacity: true, _count: { select: { members: true } } } });
        if (!room || room.visibility !== RoomVisibility.PUBLIC) throw new NotFoundException('Public room not found');
        const existing = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
        if (existing) return { success: true, joined: false, message: 'Already a member' };
        const capacity = await tx.room.updateMany({
          where: { id: roomId, memberCount: { lt: room.capacity } },
          data: { memberCount: { increment: 1 } },
        });
        if (capacity.count !== 1) throw new ConflictException('Room is full');
        await tx.roomMember.create({ data: { roomId, userId } });
        return { success: true, joined: true };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { success: true, joined: false, message: 'Already a member' };
      }
      throw error;
    }
  }

  async leave(roomId: string, userId: string) {
    return this.serializable(async (tx) => {
      const member = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } } });
      if (!member) throw new NotFoundException('Membership not found');
      if (member.role === RoomMemberRole.HOST) throw new ConflictException('The host must transfer ownership or delete the room before leaving');
      await tx.roomMember.delete({ where: { id: member.id } });
      const updated = await tx.room.updateMany({ where: { id: roomId, memberCount: { gt: 1 } }, data: { memberCount: { decrement: 1 } } });
      if (updated.count !== 1) throw new ConflictException('Room membership count is inconsistent');
      return { success: true };
    });
  }

  async members(roomId: string, userId: string) {
    await this.requireRoomMember(roomId, userId);
    return this.prisma.roomMember.findMany({
      where: { roomId },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
      select: {
        userId: true,
        role: true,
        joinedAt: true,
        user: { select: { profile: { select: { displayName: true, avatarUrl: true } } } },
      },
    }).then((members) => members.map((member) => ({
      userId: member.userId,
      role: member.role,
      joinedAt: member.joinedAt,
      displayName: member.user.profile?.displayName ?? null,
      avatarUrl: member.user.profile?.avatarUrl ?? null,
    })));
  }

  async createInvite(roomId: string, userId: string, dto: CreateInviteDto) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + dto.expiresInMinutes * 60_000);
    const invite = await this.serializable(async (tx) => {
      const host = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { role: true } });
      if (!host) throw new NotFoundException('Room not found');
      if (host.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can create invitations');
      return tx.roomInvite.create({
        data: { roomId, createdById: userId, tokenHash: this.hashInvite(token), expiresAt, maxUses: dto.maxUses ?? null },
        select: { id: true, expiresAt: true, maxUses: true },
      });
    });
    return { id: invite.id, token, expiresAt: invite.expiresAt, maxUses: invite.maxUses };
  }

  async acceptInvite(token: string, userId: string) {
    const tokenHash = this.hashInvite(token);
    try {
      return await this.serializable(async (tx) => {
        const invite = await tx.roomInvite.findUnique({
          where: { tokenHash },
          select: { id: true, roomId: true, expiresAt: true, maxUses: true, useCount: true, revokedAt: true },
        });
        if (!invite || invite.revokedAt || invite.expiresAt <= new Date() || (invite.maxUses !== null && invite.useCount >= invite.maxUses)) {
          throw new NotFoundException('Invitation is invalid or expired');
        }
        const existing = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId: invite.roomId, userId } } });
        if (existing) return { success: true, joined: false, roomId: invite.roomId };
        const room = await tx.room.findUnique({ where: { id: invite.roomId }, select: { capacity: true } });
        if (!room) throw new NotFoundException('Room not found');
        const capacity = await tx.room.updateMany({
          where: { id: invite.roomId, memberCount: { lt: room.capacity } },
          data: { memberCount: { increment: 1 } },
        });
        if (capacity.count !== 1) throw new ConflictException('Room is full');
        const claimed = await tx.roomInvite.updateMany({
          where: {
            id: invite.id,
            revokedAt: null,
            expiresAt: { gt: new Date() },
            ...(invite.maxUses !== null ? { useCount: { lt: invite.maxUses } } : {}),
          },
          data: { useCount: { increment: 1 } },
        });
        if (claimed.count !== 1) throw new ConflictException('Invitation has reached its usage limit');
        await tx.roomMember.create({ data: { roomId: invite.roomId, userId } });
        return { success: true, joined: true, roomId: invite.roomId };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return { success: true, joined: false };
      }
      throw error;
    }
  }

  async listInvites(roomId: string, userId: string) {
    await this.requireHost(roomId, userId);
    return this.prisma.roomInvite.findMany({
      where: { roomId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        expiresAt: true,
        maxUses: true,
        useCount: true,
        revokedAt: true,
        createdAt: true,
      },
    });
  }

  async revokeInvite(roomId: string, inviteId: string, userId: string) {
    return this.serializable(async (tx) => {
      const host = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { role: true } });
      if (!host) throw new NotFoundException('Room not found');
      if (host.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can revoke invitations');
      const result = await tx.roomInvite.updateMany({ where: { id: inviteId, roomId, revokedAt: null }, data: { revokedAt: new Date() } });
      if (!result.count) throw new NotFoundException('Invitation not found');
      return { success: true };
    });
  }
}
