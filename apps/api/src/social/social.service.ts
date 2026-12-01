import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, RoomMemberRole } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService) {}

  private async requireMember(roomId: string, userId: string) {
    const member = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      select: { role: true, user: { select: { profile: { select: { displayName: true, avatarUrl: true } } } } },
    });
    if (!member) throw new NotFoundException('Room not found');
    return member;
  }

  async messages(roomId: string, userId: string, before?: string) {
    await this.requireMember(roomId, userId);
    const items = await this.prisma.roomMessage.findMany({
      where: { roomId, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
      take: 50, orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } } } },
    });
    return items.reverse();
  }

  async sendMessage(roomId: string, userId: string, content: string) {
    await this.requireMember(roomId, userId);
    const message = content?.trim();
    if (!message || message.length > 1000) throw new BadRequestException('Message must contain 1–1000 characters');
    return this.prisma.roomMessage.create({
      data: { roomId, userId, content: message },
      include: { user: { select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } } } },
    });
  }

  async vote(roomId: string, itemId: string, userId: string, value: number) {
    await this.requireMember(roomId, userId);
    if (value !== 1 && value !== -1) throw new BadRequestException('Vote must be 1 or -1');
    const item = await this.prisma.roomQueueItem.findFirst({ where: { id: itemId, roomId }, select: { id: true } });
    if (!item) throw new NotFoundException('Queue item not found');
    await this.prisma.roomQueueVote.upsert({
      where: { queueItemId_userId: { queueItemId: itemId, userId } },
      create: { queueItemId: itemId, userId, value },
      update: { value },
    });
    return this.queue(roomId, userId);
  }

  async queue(roomId: string, userId: string) {
    await this.requireMember(roomId, userId);
    const items = await this.prisma.roomQueueItem.findMany({
      where: { roomId },
      include: {
        track: { select: { id: true, provider: true, providerTrackId: true, title: true, artist: true, durationMs: true, artworkUrl: true } },
        addedBy: { select: { id: true, profile: { select: { displayName: true } } } },
        votes: { select: { userId: true, value: true } },
      },
    });
    return items.map(({ votes, ...item }) => ({
      ...item, score: votes.reduce((sum, vote) => sum + vote.value, 0),
      voteCount: votes.length, myVote: votes.find(vote => vote.userId === userId)?.value ?? 0,
    })).sort((a, b) => b.score - a.score || a.position - b.position);
  }

  async moveQueueItem(roomId: string, itemId: string, userId: string, direction: 'UP' | 'DOWN') {
    const member = await this.requireMember(roomId, userId);
    if (member.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the host can reorder the queue');
    return this.prisma.$transaction(async tx => {
      const items = await tx.roomQueueItem.findMany({ where: { roomId }, orderBy: { position: 'asc' }, select: { id: true, position: true } });
      const index = items.findIndex(item => item.id === itemId);
      const target = items[index + (direction === 'UP' ? -1 : 1)];
      if (index < 0) throw new NotFoundException('Queue item not found');
      if (!target) return items;
      const current = items[index];
      const temporary = -1;
      await tx.roomQueueItem.update({ where: { id: current.id }, data: { position: temporary } });
      await tx.roomQueueItem.update({ where: { id: target.id }, data: { position: current.position } });
      await tx.roomQueueItem.update({ where: { id: current.id }, data: { position: target.position } });
      return tx.roomQueueItem.findMany({ where: { roomId }, orderBy: { position: 'asc' } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }
}
