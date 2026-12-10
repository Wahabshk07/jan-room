import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { UpsertArtistProfileDto } from './dto/upsert-artist-profile.dto';

@Injectable()
export class ArtistsService {
  constructor(private readonly prisma: PrismaService) {}

  getMyProfile(userId: string) {
    return this.prisma.artistProfile.findUnique({ where: { userId } });
  }

  saveMyProfile(userId: string, dto: UpsertArtistProfileDto) {
    return this.prisma.artistProfile.upsert({
      where: { userId },
      create: { userId, ...dto, genres: dto.genres.map((genre) => genre.trim()).filter(Boolean) },
      update: { ...dto, genres: dto.genres.map((genre) => genre.trim()).filter(Boolean) },
    });
  }
}