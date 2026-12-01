import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../database/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_DAYS = 30;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async issueSession(userId: string, metadata?: { userAgent?: string; ipAddress?: string }) {
    const refreshToken = randomBytes(48).toString('base64url');
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);
    const session = await this.prisma.authSession.create({
      data: {
        userId,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
        userAgent: metadata?.userAgent?.slice(0, 512),
        ipAddress: metadata?.ipAddress?.slice(0, 64),
      },
    });
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, email: true, profile: { select: { displayName: true, avatarUrl: true } } },
    });
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, sid: session.id, email: user.email },
      { expiresIn: ACCESS_TOKEN_TTL },
    );
    return { accessToken, refreshToken, expiresAt: session.expiresAt, user };
  }

  async register(dto: RegisterDto, metadata?: { userAgent?: string; ipAddress?: string }) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) throw new ConflictException('An account with this email already exists');

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id });
    let user: { id: string };
    try {
      user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          profile: { create: { displayName: dto.displayName.trim() } },
        },
        select: { id: true },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists');
      }
      throw error;
    }
    return this.issueSession(user.id, metadata);
  }

  async login(dto: LoginDto, metadata?: { userAgent?: string; ipAddress?: string }) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Email or password is incorrect');
    }
    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) throw new UnauthorizedException('Email or password is incorrect');
    return this.issueSession(user.id, metadata);
  }

  async refresh(refreshToken?: string, metadata?: { userAgent?: string; ipAddress?: string }) {
    if (!refreshToken) throw new UnauthorizedException('Refresh session is missing');
    const tokenHash = this.hashToken(refreshToken);
    const existing = await this.prisma.authSession.findUnique({ where: { tokenHash } });
    if (!existing || existing.revokedAt || existing.expiresAt <= new Date()) {
      throw new UnauthorizedException('Refresh session is invalid or expired');
    }

    const nextToken = randomBytes(48).toString('base64url');
    const nextHash = this.hashToken(nextToken);
    const now = new Date();
    const nextExpiry = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);
    const rotated = await this.prisma.authSession.updateMany({
      where: { id: existing.id, tokenHash, revokedAt: null, expiresAt: { gt: now } },
      data: {
        tokenHash: nextHash,
        expiresAt: nextExpiry,
        userAgent: metadata?.userAgent?.slice(0, 512),
        ipAddress: metadata?.ipAddress?.slice(0, 64),
      },
    });
    if (rotated.count !== 1) throw new UnauthorizedException('Refresh session has already been used');
    const user = await this.prisma.user.findUnique({
      where: { id: existing.userId },
      select: { id: true, email: true, status: true, profile: { select: { displayName: true, avatarUrl: true } } },
    });
    if (!user || user.status !== UserStatus.ACTIVE) {
      await this.prisma.authSession.updateMany({ where: { id: existing.id }, data: { revokedAt: now } });
      throw new UnauthorizedException('Account is not active');
    }
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, sid: existing.id, email: user.email },
      { expiresIn: ACCESS_TOKEN_TTL },
    );
    return { accessToken, refreshToken: nextToken, expiresAt: nextExpiry, user };
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return;
    await this.prisma.authSession.updateMany({
      where: { tokenHash: this.hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        createdAt: true,
        profile: { select: { displayName: true, avatarUrl: true, bio: true } },
      },
    });
    if (!user) throw new UnauthorizedException();
    return user;
  }
}
