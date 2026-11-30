import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = { userId: string; email: string }>(
    err: unknown,
    user: TUser | false | null,
  ): TUser | null {
    if (err || !user) return null;
    return user;
  }
}
