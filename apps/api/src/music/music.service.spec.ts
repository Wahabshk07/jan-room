import { ForbiddenException } from '@nestjs/common';
import { MusicService } from './music.service';

describe('MusicService audio validation', () => {
  const service = Object.create(MusicService.prototype) as MusicService;
  const detect = (service as any).detectAudio.bind(service) as (buffer: Buffer) => unknown;

  it('accepts MP3 ID3 headers', () => {
    expect(detect(Buffer.from('ID3payload'))).toEqual({ extension: 'mp3', mime: 'audio/mpeg' });
  });

  it('accepts RIFF/WAVE signatures', () => {
    const buffer = Buffer.alloc(12);
    buffer.write('RIFF', 0);
    buffer.write('WAVE', 8);
    expect(detect(buffer)).toEqual({ extension: 'wav', mime: 'audio/wav' });
  });

  it('accepts FLAC signatures', () => {
    expect(detect(Buffer.from('fLaCpayload'))).toEqual({ extension: 'flac', mime: 'audio/flac' });
  });

  it('rejects files with a renamed audio extension but invalid content', () => {
    expect(detect(Buffer.from('<script>alert(1)</script>'))).toBeNull();
  });
});


describe('MusicService playback authorization', () => {
  it('rejects playback commands from non-host members before changing state', async () => {
    const prisma = { roomMember: { findUnique: jest.fn().mockResolvedValue({ role: 'MEMBER' }) } };
    const service = new MusicService(prisma as never, {} as never, {} as never);
    await expect(service.commandPlayback('room-id', 'member-id', { action: 'PLAY' }))
      .rejects.toThrow(ForbiddenException);
    expect(prisma.roomMember.findUnique).toHaveBeenCalledTimes(1);
  });
});
