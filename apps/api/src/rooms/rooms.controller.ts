import {
  Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';
import { AcceptInviteDto } from './dto/accept-invite.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { ListRoomsDto } from './dto/list-rooms.dto';
import { CreateInviteDto } from './dto/create-invite.dto';
import { RoomsService } from './rooms.service';

type AuthRequest = Request & { user: { userId: string } };

@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Get()
  listPublic(@Query() query: ListRoomsDto) {
    return this.rooms.listPublic(query);
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  listMine(@Req() request: AuthRequest) {
    return this.rooms.listMine(request.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Req() request: AuthRequest, @Body() dto: CreateRoomDto) {
    return this.rooms.create(request.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('invites/accept')
  acceptInvite(@Req() request: AuthRequest, @Body() dto: AcceptInviteDto) {
    return this.rooms.acceptInvite(dto.token, request.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':roomId/members')
  members(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest) {
    return this.rooms.members(roomId, request.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':roomId/join')
  join(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest) {
    return this.rooms.joinPublic(roomId, request.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':roomId/transfer-ownership')
  transferOwnership(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest, @Body('newHostId', ParseUUIDPipe) newHostId: string) {
    return this.rooms.transferOwnership(roomId, request.user.userId, newHostId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':roomId/members/:memberUserId')
  removeMember(@Param('roomId', ParseUUIDPipe) roomId: string, @Param('memberUserId', ParseUUIDPipe) memberUserId: string, @Req() request: AuthRequest) {
    return this.rooms.removeMember(roomId, request.user.userId, memberUserId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':roomId/leave')
  leave(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest) {
    return this.rooms.leave(roomId, request.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':roomId/invites')
  createInvite(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest, @Body() dto: CreateInviteDto) {
    return this.rooms.createInvite(roomId, request.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get(':roomId/invites')
  listInvites(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest) {
    return this.rooms.listInvites(roomId, request.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':roomId/invites/:inviteId')
  revokeInvite(
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
    @Req() request: AuthRequest,
  ) {
    return this.rooms.revokeInvite(roomId, inviteId, request.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':roomId')
  update(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest, @Body() dto: UpdateRoomDto) {
    return this.rooms.update(roomId, request.user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':roomId')
  delete(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: AuthRequest) {
    return this.rooms.delete(roomId, request.user.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':roomId')
  getById(@Param('roomId', ParseUUIDPipe) roomId: string, @Req() request: Request & { user?: { userId: string } }) {
    return this.rooms.getById(roomId, request.user?.userId);
  }
}
