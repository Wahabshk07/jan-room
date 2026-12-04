import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, RoomMemberRole } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { RedisRateLimiter } from './redis-rate-limiter.service';

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService, private readonly limiter: RedisRateLimiter) {}

  private async requireMember(roomId: string, userId: string) {
    const member = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
      select: { role: true, user: { select: { profile: { select: { displayName: true, avatarUrl: true } } } } },
    });
    if (!member) throw new NotFoundException('Room not found');
    return member;
  }

  async messages(roomId: string, userId: string, before?: string, beforeId?: string) {
    return (await this.messagePage(roomId, userId, before, beforeId)).items;
  }

  async messagePage(roomId: string, userId: string, before?: string, beforeId?: string, after?: string, afterId?: string) {
    await this.requireMember(roomId, userId);
    await this.limiter.consume(`messages:${roomId}:${userId}`, 60, 60_000);
    if (Boolean(before) !== Boolean(beforeId) || Boolean(after) !== Boolean(afterId) || (before && after)) throw new BadRequestException('Provide one complete message cursor');
    const cursor = before ?? after;
    const cursorId = beforeId ?? afterId;
    if (cursor && (!Number.isFinite(Date.parse(cursor)) || Number.isNaN(new Date(cursor).getTime()))) throw new BadRequestException('Invalid message cursor');
    if (cursorId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cursorId)) throw new BadRequestException('Invalid message cursor');
    const date = cursor ? new Date(cursor) : null;
    const cursorWhere = date && cursorId ? { OR: [{ createdAt: { [after ? 'gt' : 'lt']: date } }, { createdAt: date, id: { [after ? 'gt' : 'lt']: cursorId } }] } : {};
    const rows = await this.prisma.roomMessage.findMany({
      where: { roomId, ...cursorWhere },
      take: 51, orderBy: [{ createdAt: after ? 'asc' : 'desc' }, { id: after ? 'asc' : 'desc' }],
      include: { user: { select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } } } },
    });
    const hasMore = rows.length > 50;
    const page = rows.slice(0, 50);
    const edge = page[page.length - 1];
    return {
      items: after || !before ? page : page.reverse(),
      hasMore,
      nextCursor: hasMore && edge ? { ...(after ? { after: edge.createdAt.toISOString(), afterId: edge.id } : { before: edge.createdAt.toISOString(), beforeId: edge.id }) } : null,
    };
  }

  async sendMessage(roomId: string, userId: string, content: string) {
    await this.requireMember(roomId, userId);
    await this.limiter.consume(`chat:${roomId}:${userId}`, 8, 10_000);
    if (typeof content !== 'string') throw new BadRequestException('Message must be text');
    const message = content.trim();
    if (!message || message.length > 1000) throw new BadRequestException('Message must contain 1–1000 characters');
    return this.prisma.roomMessage.create({
      data: { roomId, userId, content: message },
      include: { user: { select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } } } },
    });
  }

  async vote(roomId: string, itemId: string, userId: string, value: number) {
    await this.requireMember(roomId, userId);
    await this.limiter.consume(`vote:${roomId}:${userId}`, 30, 60_000);
    if (value !== 1 && value !== -1) throw new BadRequestException('Vote must be 1 or -1');
    await this.serializable(async tx => {
      await this.lockRoom(tx, roomId);
      const currentMember = await tx.roomMember.findUnique({
        where: { roomId_userId: { roomId, userId } }, select: { id: true },
      });
      if (!currentMember) throw new NotFoundException('Room not found');
      const item = await tx.roomQueueItem.findFirst({ where: { id: itemId, roomId }, select: { id: true } });
      if (!item) throw new NotFoundException('Queue item not found');
      await tx.roomQueueVote.upsert({
        where: { queueItemId_userId: { queueItemId: itemId, userId } },
        create: { queueItemId: itemId, userId, value },
        update: { value },
      });
    });
    return this.queue(roomId, userId);
  }

  async queue(roomId: string, userId: string) {
    await this.requireMember(roomId, userId);
    await this.limiter.consume(`queue:${roomId}:${userId}`, 60, 60_000);
    const [items, totals, mine] = await Promise.all([
      this.prisma.roomQueueItem.findMany({
        where: { roomId },
        include: {
          track: { select: { id: true, provider: true, providerTrackId: true, title: true, artist: true, durationMs: true, artworkUrl: true } },
          addedBy: { select: { id: true, profile: { select: { displayName: true } } } },
        },
      }),
      this.prisma.roomQueueVote.groupBy({
        by: ['queueItemId'],
        where: { queueItem: { is: { roomId } } },
        _sum: { value: true },
        _count: { _all: true },
      }),
      this.prisma.roomQueueVote.findMany({
        where: { userId, queueItem: { is: { roomId } } },
        select: { queueItemId: true, value: true },
      }),
    ]);
    const scores = new Map(totals.map(row => [row.queueItemId, { score: row._sum.value ?? 0, voteCount: row._count._all }]));
    const myVotes = new Map(mine.map(vote => [vote.queueItemId, vote.value]));
    return items.map(item => ({
      ...item,
      score: scores.get(item.id)?.score ?? 0,
      voteCount: scores.get(item.id)?.voteCount ?? 0,
      myVote: myVotes.get(item.id) ?? 0,
    })).sort((a, b) => b.score - a.score || a.position - b.position || a.id.localeCompare(b.id));
  }

  async throttleRoomJoin(userId: string) {
    await this.limiter.consume(`room-join:${userId}`, 20, 60_000);
  }

  async throttleMusicSearch(userId: string) {
    await this.limiter.consume(`music-search:${userId}`, 20, 60_000);
  }

  async throttleQueueWrite(roomId: string, userId: string) {
    await this.requireMember(roomId, userId);
    await this.limiter.consume(`queue-write:${roomId}:${userId}`, 20, 60_000);
  }

  async throttleUpload(userId: string) {
    await this.limiter.consume(`music-upload:${userId}`, 5, 60 * 60_000);
  }

  async throttleQueueRead(roomId: string, userId: string) {
    await this.requireMember(roomId, userId);
    await this.limiter.consume(`queue-read:${roomId}:${userId}`, 60, 60_000);
  }

  async throttlePlaybackRead(roomId: string, userId: string) {
    await this.requireMember(roomId, userId);
    await this.limiter.consume(`playback-read:${roomId}:${userId}`, 60, 60_000);
  }

  async throttlePlayback(roomId: string, userId: string) {
    await this.limiter.consume(`playback:${roomId}:${userId}`, 30, 10_000);
  }

  private async lockRoom(tx: Prisma.TransactionClient, roomId: string): Promise<void> {
    await tx.$queryRaw`SELECT id FROM rooms WHERE id = ${roomId}::uuid FOR UPDATE`;
  }

  private async serializable<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || !['P2002', 'P2034'].includes(error.code) || attempt === 2) throw error;
      }
    }
    throw new Error('Serializable transaction retry limit reached');
  }

  async moveQueueItem(roomId: string, itemId: string, userId: string, direction: 'UP' | 'DOWN') {
    const member = await this.requireMember(roomId, userId);
    await this.limiter.consume(`reorder:${roomId}:${userId}`, 10, 60_000);
    if (member.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the host can reorder the queue');
    return this.serializable(async tx => {
      await this.lockRoom(tx, roomId);
      const currentMember = await tx.roomMember.findUnique({ where: { roomId_userId: { roomId, userId } }, select: { role: true } });
      if (currentMember?.role !== RoomMemberRole.HOST) throw new ForbiddenException('Only the room host can reorder the queue');
      const items = await tx.roomQueueItem.findMany({ where: { roomId }, orderBy: [{ position: 'asc' }, { id: 'asc' }], select: { id: true, position: true } });
      const index = items.findIndex(item => item.id === itemId);
      if (index < 0) throw new NotFoundException('Queue item not found');
      const target = items[index + (direction === 'UP' ? -1 : 1)];
      if (!target) return items;
      const current = items[index];
      const temporary = Math.min(-1, ...items.map(item => item.position)) - 1;
      await tx.roomQueueItem.update({ where: { id: current.id }, data: { position: temporary } });
      await tx.roomQueueItem.update({ where: { id: target.id }, data: { position: current.position } });
      await tx.roomQueueItem.update({ where: { id: current.id }, data: { position: target.position } });
      return tx.roomQueueItem.findMany({ where: { roomId }, orderBy: [{ position: 'asc' }, { id: 'asc' }] });
    });
  }
}
