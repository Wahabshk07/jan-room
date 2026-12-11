import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReviewArtistApplicationDto {
  @IsIn(['APPROVE', 'REJECT', 'REQUEST_INFORMATION', 'SUSPEND', 'RESTORE'])
  action!: 'APPROVE' | 'REJECT' | 'REQUEST_INFORMATION' | 'SUSPEND' | 'RESTORE';
  @IsOptional() @IsString() @MaxLength(2000)
  note?: string;
}