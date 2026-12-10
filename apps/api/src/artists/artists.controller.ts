import { Body, Controller, Get, Put, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpsertArtistProfileDto } from './dto/upsert-artist-profile.dto';
import { ArtistsService } from './artists.service';

type AuthRequest = Request & { user: { userId: string } };

@UseGuards(JwtAuthGuard)
@Controller('artists')
export class ArtistsController {
  constructor(private readonly artists: ArtistsService) {}

  @Get('me')
  getMyProfile(@Req() request: AuthRequest) {
    return this.artists.getMyProfile(request.user.userId);
  }

  @Put('me')
  saveMyProfile(@Req() request: AuthRequest, @Body() dto: UpsertArtistProfileDto) {
    return this.artists.saveMyProfile(request.user.userId, dto);
  }
}