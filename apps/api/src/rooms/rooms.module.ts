import { Module } from '@nestjs/common';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt-auth.guard';

@Module({
  controllers: [RoomsController],
  providers: [RoomsService, OptionalJwtAuthGuard],
  exports: [RoomsService],
})
export class RoomsModule {}
