import {
  ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect,
  SubscribeMessage, WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { Inject, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { isUUID, validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { MusicService } from './music.service';
import { PlaybackCommandDto } from './dto/playback-command.dto';
import { SocialService } from '../social/social.service';
import { getAllowedOrigins } from '../config/allowed-origins';
import { MetricsService } from '../observability/metrics.service';

const SESSION_REVOCATION_SWEEP_INTERVAL_MS = 10_000;

type AuthenticatedSocket = Socket & { data: { userId?: string; sessionId?: string; expiresAt?: number; roomIds?: Set<string> } };

@WebSocketGateway({
  namespace: '/music',
  cors: { origin: getAllowedOrigins(), credentials: true },
})
export class MusicGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit, OnModuleDestroy {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(MusicGateway.name);
  private revocationSweep?: ReturnType<typeof setInterval>;

  constructor(private readonly jwt: JwtService, private readonly music: MusicService, private readonly social: SocialService, @Inject(MetricsService) private readonly metrics: Pick<MetricsService, 'recordSocket'> = { recordSocket: () => undefined },
  ) {}

  private logSocket(event: string, client: AuthenticatedSocket, extra: Record<string, unknown> = {}) {
    // Privacy-safe: socket id + outcome only — never tokens, emails, or message bodies.
    this.logger.log(JSON.stringify({ event, socketId: client.id, ...extra }));
  }

  onModuleInit() {
    this.revocationSweep = setInterval(() => {
      void this.sweepInactiveSessions();
    }, SESSION_REVOCATION_SWEEP_INTERVAL_MS);
    this.revocationSweep.unref?.();
  }

  onModuleDestroy() {
    if (this.revocationSweep) clearInterval(this.revocationSweep);
  }

  async sweepInactiveSessions() {
    if (!this.server) return;
    try {
      const sockets = await this.server.fetchSockets();
      await Promise.allSettled(sockets.map(async socket => {
        const client = socket as unknown as AuthenticatedSocket;
        if (!await this.isSocketActive(client)) return;
        for (const roomId of [...(client.data.roomIds ?? [])]) {
          await this.ensureRoomAccess(client, roomId, client.data.userId!);
        }
      }));
    } catch {
      // A failed sweep must not crash the gateway. Every protected event still
      // validates its session before doing work, and the next sweep retries.
    }
  }

  async handleConnection(client: AuthenticatedSocket) {
    this.metrics.recordSocket('connect');
    const token = client.handshake.auth?.token;
    if (typeof token !== 'string' || !token) {
      this.logSocket('socket.connect', client, { ok: false, reason: 'missing_token' });
      client.disconnect(true);
      return;
    }
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; sid?: string; exp?: number }>(token);
      if (!payload.sub || !isUUID(payload.sub) || !payload.sid || !isUUID(payload.sid) || typeof payload.exp !== 'number') throw new Error('Invalid token claims');
      client.data.userId = payload.sub;
      client.data.sessionId = payload.sid;
      client.data.expiresAt = payload.exp * 1000;
      if (!await this.isSocketActive(client)) {
        this.logSocket('socket.connect', client, { ok: false, reason: 'session_inactive' });
        return;
      }
      this.logSocket('socket.connect', client, { ok: true });
    } catch {
      this.logSocket('socket.connect', client, { ok: false, reason: 'auth_failed' });
      client.disconnect(true);
    }
  }

  private async isSocketActive(client: AuthenticatedSocket) {
    if (!client.data.userId || !client.data.sessionId || !client.data.expiresAt || Date.now() >= client.data.expiresAt) {
      client.disconnect(true);
      return false;
    }
    try {
      if (!await this.music.isSessionActive(client.data.sessionId, client.data.userId)) {
        client.disconnect(true);
        return false;
      }
      return true;
    } catch {
      // Fail closed: an unavailable session store must never authorize a socket.
      client.disconnect(true);
      return false;
    }
  }

  private async ensureRoomAccess(client: AuthenticatedSocket, roomId: string, userId: string) {
    try {
      await this.music.canAccessRoom(roomId, userId);
      return true;
    } catch (error) {
      // Only a confirmed authorization failure should evict the socket.
      // Infrastructure failures must deny this operation without corrupting presence.
      if (!(error instanceof ForbiddenException) && !(error instanceof NotFoundException)) return false;
      client.data.roomIds?.delete(roomId);
      await client.leave(`room:${roomId}`);
      await this.publishPresence(roomId);
      return false;
    }
  }

  private async publishPresence(roomId: string) {
    const room = `room:${roomId}`;
    const sockets = await this.server.in(room).fetchSockets();
    const userIds = [...new Set(sockets.map(socket => socket.data.userId as string | undefined).filter((id): id is string => Boolean(id)))];
    this.server.to(room).emit('room:presence', { roomId, onlineCount: userIds.length, userIds });
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    this.metrics.recordSocket('disconnect');
    this.logSocket('socket.disconnect', client, { rooms: client.data.roomIds?.size ?? 0 });
    for (const roomId of client.data.roomIds ?? []) await this.publishPresence(roomId);
  }

  @SubscribeMessage('room:join')
  async joinRoom(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string }) {
    this.metrics.recordSocket('room:join');
    if (!await this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId)) {
      return { success: false, error: 'INVALID_ROOM' };
    }
    const roomId: string = requestedRoomId;
    try {
      await this.social.throttleRoomJoin(userId);
      await this.music.canAccessRoom(roomId, userId);
      // Warm the shared Audius catalog without adding latency to the room join ack.
      void Promise.resolve(this.music.preloadCatalog?.()).catch(() => undefined);
      const [queue, playback, messages] = await Promise.all([
        this.social.queue(roomId, userId),
        this.music.getPlayback(roomId, userId),
        this.social.messages(roomId, userId),
      ]);
      await client.join(`room:${roomId}`);
      client.data.roomIds ??= new Set<string>();
      client.data.roomIds.add(roomId);
      await this.publishPresence(roomId);
      return { success: true, data: { queue, playback: { ...playback, serverNow: Date.now() }, messages } };
    } catch {
      return { success: false, error: 'ROOM_ACCESS_DENIED' };
    }
  }

  @SubscribeMessage('room:leave')
  async leaveRoom(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string }) {
    if (!await this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const roomId = body?.roomId;
    if (typeof roomId !== 'string' || !isUUID(roomId)) return { success: false, error: 'INVALID_ROOM' };
    if (!client.data.roomIds?.has(roomId)) return { success: true };
    client.data.roomIds.delete(roomId);
    await client.leave(`room:${roomId}`);
    await this.publishPresence(roomId);
    return { success: true };
  }

  @SubscribeMessage('playback:command')
  async playbackCommand(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { roomId?: string; command?: PlaybackCommandDto },
  ) {
    this.metrics.recordSocket('playback:command');
    if (!await this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    const requestedCommand = body?.command;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId) || !requestedCommand) {
      return { success: false, error: 'INVALID_COMMAND' };
    }
    const roomId: string = requestedRoomId;
    try {
      if (!client.data.roomIds?.has(roomId)) return { success: false, error: 'JOIN_ROOM_FIRST' };
      // Socket room membership is only a routing optimization, never authorization.
      if (!await this.ensureRoomAccess(client, roomId, userId)) return { success: false, error: 'ROOM_ACCESS_DENIED' };
      await this.social.throttlePlayback(roomId, userId);
      const command = plainToInstance(PlaybackCommandDto, requestedCommand);
      const validationErrors = await validate(command);
      if (validationErrors.length) return { success: false, error: 'INVALID_COMMAND' };
      const snapshot = await this.music.commandPlayback(roomId, userId, command);
      const synchronized = { ...snapshot, serverNow: Date.now() };
      this.server.to(`room:${roomId}`).emit('playback:state', synchronized);
      return { success: true, data: synchronized };
    } catch (error) {
      if (error instanceof ConflictException) {
        const latest = await this.music.getPlayback(roomId, userId);
        return { success: false, error: 'STALE_PLAYBACK_STATE', data: { ...latest, serverNow: Date.now() } };
      }
      return { success: false, error: 'PLAYBACK_COMMAND_FAILED' };
    }
  }

  @SubscribeMessage('chat:send')
  async sendChat(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string; content?: string }) {
    this.metrics.recordSocket('chat:send');
    if (!await this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const roomId = body?.roomId;
    if (!userId || typeof roomId !== 'string' || !isUUID(roomId)) return { success: false, error: 'INVALID_ROOM' };
    try {
      if (!client.data.roomIds?.has(roomId)) return { success: false, error: 'JOIN_ROOM_FIRST' };
      if (!await this.ensureRoomAccess(client, roomId, userId)) return { success: false, error: 'ROOM_ACCESS_DENIED' };
      const message = await this.social.sendMessage(roomId, userId, body?.content ?? '');
      this.server.to(`room:${roomId}`).emit('chat:message', message);
      return { success: true, data: message };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'MESSAGE_FAILED' };
    }
  }

  @SubscribeMessage('queue:changed')
  async queueChanged(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string }) {
    this.metrics.recordSocket('queue:changed');
    if (!await this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId)) {
      return { success: false, error: 'INVALID_ROOM' };
    }
    const roomId: string = requestedRoomId;
    try {
      if (!client.data.roomIds?.has(roomId)) return { success: false, error: 'JOIN_ROOM_FIRST' };
      if (!await this.ensureRoomAccess(client, roomId, userId)) return { success: false, error: 'ROOM_ACCESS_DENIED' };
      const queue = await this.social.queue(roomId, userId);
      client.to(`room:${roomId}`).emit('queue:state', queue);
      return { success: true };
    } catch {
      return { success: false, error: 'ROOM_ACCESS_DENIED' };
    }
  }
}
