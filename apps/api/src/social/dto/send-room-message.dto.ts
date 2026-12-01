import { IsString, Length } from 'class-validator';

export class SendRoomMessageDto {
  @IsString()
  @Length(1, 1000)
  content!: string;
}
