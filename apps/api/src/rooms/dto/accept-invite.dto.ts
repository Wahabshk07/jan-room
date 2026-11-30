import { IsString, MinLength, MaxLength } from 'class-validator';

export class AcceptInviteDto {
  @IsString()
  @MinLength(32)
  @MaxLength(128)
  token!: string;
}
