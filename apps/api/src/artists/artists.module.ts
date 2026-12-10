import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ArtistsController } from './artists.controller';
import { ArtistsService } from './artists.service';
import { ArtistAccessGuard } from './guards/artist-access.guard';
import { OperatorGuard } from './guards/operator.guard';

@Module({
  imports: [AuthModule],
  controllers: [ArtistsController],
  providers: [ArtistsService, ArtistAccessGuard, OperatorGuard],
})
export class ArtistsModule {}