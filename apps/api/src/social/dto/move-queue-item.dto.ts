import { IsIn } from 'class-validator';

export class MoveQueueItemDto {
  @IsIn(['UP', 'DOWN'])
  direction!: 'UP' | 'DOWN';
}
