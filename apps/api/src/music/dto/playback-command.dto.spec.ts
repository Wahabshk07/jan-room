import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PlaybackCommandDto } from './playback-command.dto';

describe('PlaybackCommandDto', () => {
  it('requires a non-negative expected version', async () => {
    const missing = plainToInstance(PlaybackCommandDto, { action: 'PLAY' });
    const invalid = plainToInstance(PlaybackCommandDto, { action: 'PLAY', expectedVersion: -1 });
    const valid = plainToInstance(PlaybackCommandDto, { action: 'PLAY', expectedVersion: 0 });

    expect(await validate(missing)).not.toHaveLength(0);
    expect(await validate(invalid)).not.toHaveLength(0);
    expect(await validate(valid)).toHaveLength(0);
  });
});
