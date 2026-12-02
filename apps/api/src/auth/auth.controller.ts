import {
  BadRequestException, Body, Controller, Get, Headers, Ip, Post, Req, Res, UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { isAllowedOrigin } from '../config/allowed-origins';

const REFRESH_COOKIE = 'jam_room_refresh';

type AuthRequest = Request & { user: { userId: string; email: string } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  private metadata(userAgent?: string, ipAddress?: string) {
    return { userAgent, ipAddress };
  }

  private assertTrustedOrigin(request: Request) {
    if (!isAllowedOrigin(request.headers.origin)) {
      throw new BadRequestException('Request origin is not allowed');
    }
  }

  private setRefreshCookie(response: Response, token: string, expiresAt: Date) {
    response.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
      expires: expiresAt,
    });
  }

  @Post('register')
  async register(@Req() request: Request, @Body() dto: RegisterDto, @Headers('user-agent') userAgent: string, @Ip() ip: string, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(request);
    const result = await this.auth.register(dto, this.metadata(userAgent, ip));
    this.setRefreshCookie(response, result.refreshToken, result.expiresAt);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Post('login')
  async login(@Req() request: Request, @Body() dto: LoginDto, @Headers('user-agent') userAgent: string, @Ip() ip: string, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(request);
    const result = await this.auth.login(dto, this.metadata(userAgent, ip));
    this.setRefreshCookie(response, result.refreshToken, result.expiresAt);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Post('forgot-password')
  async forgotPassword(@Req() request: Request, @Body() dto: ForgotPasswordDto) {
    this.assertTrustedOrigin(request);
    await this.auth.forgotPassword(dto.email);
    return { message: 'If an account exists for that email, a password reset link has been sent.' };
  }

  @Post('reset-password')
  async resetPassword(@Req() request: Request, @Body() dto: ResetPasswordDto, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(request);
    await this.auth.resetPassword(dto.token, dto.password);
    response.clearCookie(REFRESH_COOKIE, {
      httpOnly: true, secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', path: '/api/v1/auth',
    });
    return { message: 'Password reset successfully. Please log in again.' };
  }

  @Post('refresh')
  async refresh(@Req() request: Request, @Headers('user-agent') userAgent: string, @Ip() ip: string, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(request);
    const result = await this.auth.refresh(request.cookies?.[REFRESH_COOKIE] as string | undefined, this.metadata(userAgent, ip));
    this.setRefreshCookie(response, result.refreshToken, result.expiresAt);
    return { accessToken: result.accessToken, user: result.user };
  }

  @Post('logout')
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    this.assertTrustedOrigin(request);
    await this.auth.logout(request.cookies?.[REFRESH_COOKIE] as string | undefined);
    response.clearCookie(REFRESH_COOKIE, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/v1/auth' });
    return { success: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() request: AuthRequest) {
    return this.auth.getProfile(request.user.userId);
  }
}
