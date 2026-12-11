import { IsArray, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class UpsertArtistProfileDto {
  @IsString() @MinLength(2) @MaxLength(80)
  stageName!: string;

  @IsString() @MinLength(2) @MaxLength(80)
  city!: string;

  @IsArray() @IsString({ each: true })
  genres!: string[];

  @IsOptional() @IsString() @MaxLength(500)
  bio?: string;

  @IsOptional() @IsUrl() @MaxLength(2048)
  instagramUrl?: string;

  @IsOptional() @IsUrl() @MaxLength(2048)
  spotifyUrl?: string;

  @IsOptional() @IsUrl() @MaxLength(2048)
  youtubeUrl?: string;
}