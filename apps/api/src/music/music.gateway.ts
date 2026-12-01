import {
  ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect,
  SubscribeMessage, WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { isUUID, validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { MusicService } from './music.service';
import { PlaybackCommandDto } from './dto/playback-command.dto';
import { SocialService } from '../social/social.service';

type AuthenticatedSocket = Socket & { data: { userId?: string; expiresAt?: number; roomIds?: Set<string> } };

@WebSocketGateway({
  namespace: '/music',
  cors: { origin: process.env.WEB_URL ?? 'http://localhost:3000', credentials: true },
})
export class MusicGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;

  constructor(private readonly jwt: JwtService, private readonly music: MusicService, private readonly social: SocialService) {}

  async handleConnection(client: AuthenticatedSocket) {
    const token = client.handshake.auth?.token;
    if (typeof token !== 'string' || !token) {
      client.disconnect(true);
      return;
    }
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; exp?: number }>(token);
      if (!payload.sub || !isUUID(payload.sub) || typeof payload.exp !== 'number') throw new Error('Invalid token claims');
      client.data.userId = payload.sub;
      client.data.expiresAt = payload.exp * 1000;
    } catch {
      client.disconnect(true);
    }
  }

  private isSocketActive(client: AuthenticatedSocket) {
    if (!client.data.userId || !client.data.expiresAt || Date.now() >= client.data.expiresAt) {
      client.disconnect(true);
      return false;
    }
    return true;
  }

  private async publishPresence(roomId: string) {
    const room = `room:${roomId}`;
    const sockets = await this.server.in(room).fetchSockets();
    const userIds = [...new Set(sockets.map(socket => socket.data.userId as string | undefined).filter((id): id is string => Boolean(id)))];
    this.server.to(room).emit('room:presence', { roomId, onlineCount: userIds.length, userIds });
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    for (const roomId of client.data.roomIds ?? []) await this.publishPresence(roomId);
  }

  @SubscribeMessage('room:join')
  async joinRoom(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string }) {
    if (!this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId)) {
      return { success: false, error: 'INVALID_ROOM' };
    }
    const roomId: string = requestedRoomId;
    try {
      await this.social.throttleRoomJoin(roomId, userId);
      await this.music.canAccessRoom(roomId, userId);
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

  @SubscribeMessage('playback:command')
  async playbackCommand(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { roomId?: string; command?: PlaybackCommandDto },
  ) {
    if (!this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    const requestedCommand = body?.command;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId) || !requestedCommand) {
      return { success: false, error: 'INVALID_COMMAND' };
    }
    const roomId: string = requestedRoomId;
    try {
      if (!client.data.roomIds?.has(roomId)) return { success: false, error: 'JOIN_ROOM_FIRST' };
      await this.social.throttlePlayback(roomId, userId);
      const command = plainToInstance(PlaybackCommandDto, requestedCommand);
      const validationErrors = await validate(command);
      if (validationErrors.length) return { success: false, error: 'INVALID_COMMAND' };
      const snapshot = await this.music.commandPlayback(roomId, userId, command);
      const synchronized = { ...snapshot, serverNow: Date.now() };
      this.server.to(`room:${roomId}`).emit('playback:state', synchronized);
      return { success: true, data: synchronized };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Playback command failed';
      return { success: false, error: 'PLAYBACK_COMMAND_FAILED' };
    }
  }

  @SubscribeMessage('chat:send')
  async sendChat(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string; content?: string }) {
    if (!this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const roomId = body?.roomId;
    if (!userId || typeof roomId !== 'string' || !isUUID(roomId)) return { success: false, error: 'INVALID_ROOM' };
    try {
      if (!client.data.roomIds?.has(roomId)) return { success: false, error: 'JOIN_ROOM_FIRST' };
      const message = await this.social.sendMessage(roomId, userId, body?.content ?? '');
      this.server.to(`room:${roomId}`).emit('chat:message', message);
      return { success: true, data: message };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'MESSAGE_FAILED' };
    }
  }

  @SubscribeMessage('queue:changed')
  async queueChanged(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string }) {
    if (!this.isSocketActive(client)) return { success: false, error: 'AUTH_EXPIRED' };
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId)) {
      return { success: false, error: 'INVALID_ROOM' };
    }
    const roomId: string = requestedRoomId;
    try {
      if (!client.data.roomIds?.has(roomId)) return { success: false, error: 'JOIN_ROOM_FIRST' };
      const queue = await this.social.queue(roomId, userId);
      this.server.to(`room:${roomId}`).emit('queue:state', queue);
      return { success: true };
    } catch {
      return { success: false, error: 'ROOM_ACCESS_DENIED' };
    }
  }
}
