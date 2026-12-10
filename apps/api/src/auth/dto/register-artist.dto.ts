import { IsArray, IsEmail, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export class RegisterArtistDto {
  @IsEmail() @MaxLength(254)
  email!: string;
  @IsString() @MinLength(10) @MaxLength(128)
  password!: string;
  @IsString() @MinLength(2) @MaxLength(60)
  displayName!: string;
  @IsString() @MinLength(2) @MaxLength(80)
  stageName!: string;
  @IsString() @MinLength(2) @MaxLength(80)
  city!: string;
  @IsArray() @IsString({ each: true })
  genres!: string[];
  @IsOptional() @IsString() @MaxLength(500)
  bio?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) @MaxLength(2048)
  instagramUrl?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) @MaxLength(2048)
  spotifyUrl?: string;
  @IsOptional() @IsUrl({ require_protocol: true }) @MaxLength(2048)
  youtubeUrl?: string;
}