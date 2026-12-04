import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SocialService } from './social.service';
import { SendRoomMessageDto } from './dto/send-room-message.dto';
import { VoteQueueItemDto } from './dto/vote-queue-item.dto';
import { MoveQueueItemDto } from './dto/move-queue-item.dto';

type AuthRequest = Request & { user: { userId: string } };

@Controller('rooms/:roomId')
@UseGuards(JwtAuthGuard)
export class SocialController {
  constructor(private readonly social: SocialService) {}

  @Get('messages')
  messages(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() req: AuthRequest, @Query('before') before?: string, @Query('beforeId') beforeId?: string, @Query('after') after?: string, @Query('afterId') afterId?: string) {
    return this.social.messagePage(roomId, req.user.userId, before, beforeId, after, afterId);
  }

  @Post('messages')
  sendMessage(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() req: AuthRequest, @Body() body: SendRoomMessageDto) {
    return this.social.sendMessage(roomId, req.user.userId, body.content);
  }

  @Get('collaborative-queue')
  queue(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() req: AuthRequest) {
    return this.social.queue(roomId, req.user.userId);
  }

  @Post('queue/:itemId/vote')
  vote(@Param('roomId', ParseUUIDPipe) roomId: string, @Param('itemId', ParseUUIDPipe) itemId: string, @Req() req: AuthRequest, @Body() body: VoteQueueItemDto) {
    return this.social.vote(roomId, itemId, req.user.userId, body.value);
  }

  @Post('queue/:itemId/move')
  move(@Param('roomId', ParseUUIDPipe) roomId: string, @Param('itemId', ParseUUIDPipe) itemId: string, @Req() req: AuthRequest, @Body() body: MoveQueueItemDto) {
    return this.social.moveQueueItem(roomId, itemId, req.user.userId, body.direction);
  }
}
