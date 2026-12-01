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

type AuthenticatedSocket = Socket & { data: { userId?: string; roomIds?: Set<string> } };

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
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
      if (!payload.sub || !isUUID(payload.sub)) throw new Error('Invalid subject');
      client.data.userId = payload.sub;
    } catch {
      client.disconnect(true);
    }
  }

  private async publishPresence(roomId: string) {
    const room = `room:${roomId}`;
    const sockets = await this.server.in(room).fetchSockets();
    const userIds = [...new Set(sockets.map(socket => (socket as AuthenticatedSocket).data.userId).filter((id): id is string => Boolean(id)))];
    this.server.to(room).emit('room:presence', { roomId, onlineCount: userIds.length, userIds });
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    for (const roomId of client.data.roomIds ?? []) await this.publishPresence(roomId);
  }

  @SubscribeMessage('room:join')
  async joinRoom(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string }) {
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId)) {
      return { success: false, error: 'INVALID_ROOM' };
    }
    const roomId: string = requestedRoomId;
    try {
      await this.music.canAccessRoom(roomId, userId);
      await client.join(`room:${roomId}`);
      client.data.roomIds ??= new Set<string>();
      client.data.roomIds.add(roomId);
      await this.publishPresence(roomId);
      const [queue, playback] = await Promise.all([
        this.social.queue(roomId, userId),
        this.music.getPlayback(roomId, userId),
      ]);
      return { success: true, data: { queue, playback: { ...playback, serverNow: Date.now() } } };
    } catch {
      return { success: false, error: 'ROOM_ACCESS_DENIED' };
    }
  }

  @SubscribeMessage('playback:command')
  async playbackCommand(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() body: { roomId?: string; command?: PlaybackCommandDto },
  ) {
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    const requestedCommand = body?.command;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId) || !requestedCommand) {
      return { success: false, error: 'INVALID_COMMAND' };
    }
    const roomId: string = requestedRoomId;
    try {
      const command = plainToInstance(PlaybackCommandDto, requestedCommand);
      const validationErrors = await validate(command);
      if (validationErrors.length) return { success: false, error: 'INVALID_COMMAND' };
      const snapshot = await this.music.commandPlayback(roomId, userId, command);
      const synchronized = { ...snapshot, serverNow: Date.now() };
      this.server.to(`room:${roomId}`).emit('playback:state', synchronized);
      return { success: true, data: synchronized };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Playback command failed';
      return { success: false, error: message };
    }
  }

  @SubscribeMessage('chat:send')\n  async sendChat(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string; content?: string }) {\n    const userId = client.data.userId;\n    const roomId = body?.roomId;\n    if (!userId || typeof roomId !== 'string' || !isUUID(roomId)) return { success: false, error: 'INVALID_ROOM' };\n    try {\n      const message = await this.social.sendMessage(roomId, userId, body?.content ?? '');\n      this.server.to(`room:${roomId}`).emit('chat:message', message);\n      return { success: true, data: message };\n    } catch (error) {\n      return { success: false, error: error instanceof Error ? error.message : 'MESSAGE_FAILED' };\n    }\n  }\n\n  @SubscribeMessage('queue:changed')
  async queueChanged(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() body: { roomId?: string }) {
    const userId = client.data.userId;
    const requestedRoomId = body?.roomId;
    if (typeof userId !== 'string' || !userId || typeof requestedRoomId !== 'string' || !isUUID(requestedRoomId)) {
      return { success: false, error: 'INVALID_ROOM' };
    }
    const roomId: string = requestedRoomId;
    try {
      const queue = await this.social.queue(roomId, userId);
      this.server.to(`room:${roomId}`).emit('queue:state', queue);
      return { success: true };
    } catch {
      return { success: false, error: 'ROOM_ACCESS_DENIED' };
    }
  }
}
