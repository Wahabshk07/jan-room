import { IsIn, IsInt, IsOptional, IsUUID, Min, Max } from 'class-validator';

export class PlaybackCommandDto {
  @IsIn(['PLAY', 'PAUSE', 'SEEK', 'STOP', 'NEXT'])
  action!: 'PLAY' | 'PAUSE' | 'SEEK' | 'STOP' | 'NEXT';

  @IsInt()
  @Min(0)
  expectedVersion!: number;

  @IsOptional()
  @IsUUID()
  trackId?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400000)
  positionMs?: number;
}
