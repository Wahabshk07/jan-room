import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../../database/prisma.service';

type AuthRequest = Request & { user?: { userId: string } };

@Injectable()
export class OperatorGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const userId = request.user?.userId;
    if (!userId) throw new UnauthorizedException();
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { roles: true, status: true } });
    if (!user || user.status !== 'ACTIVE') throw new UnauthorizedException();
    if (!user.roles.includes('ADMIN') && !user.roles.includes('OPERATOR')) throw new ForbiddenException('Operator access required');
    return true;
  }
}