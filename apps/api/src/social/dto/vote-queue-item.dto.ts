import { IsIn, IsInt } from 'class-validator';

export class VoteQueueItemDto {
  @IsInt()
  @IsIn([-1, 1])
  value!: number;
}
