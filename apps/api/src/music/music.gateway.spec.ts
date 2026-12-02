import { ConflictException, NotFoundException } from '@nestjs/common';
import { MusicGateway } from './music.gateway';

describe('MusicGateway connection authentication', () => {
  it('disconnects a socket without an access token', async () => {
    const jwt = { verifyAsync: jest.fn() };
    const music = { isSessionActive: jest.fn() };
    const gateway = new MusicGateway(jwt as never, music as never, {} as never);
    const client = {
      handshake: { auth: {} },
      disconnect: jest.fn(),
      data: {},
    } as never;
    await gateway.handleConnection(client);
    expect((client as any).disconnect).toHaveBeenCalledWith(true);
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('disconnects a socket when the token is invalid', async () => {
    const jwt = { verifyAsync: jest.fn().mockRejectedValue(new Error('bad token')) };
    const gateway = new MusicGateway(jwt as never, {} as never, {} as never);
    const client = {
      handshake: { auth: { token: 'invalid' } },
      disconnect: jest.fn(),
      data: {},
    } as never;
    await gateway.handleConnection(client);
    expect((client as any).disconnect).toHaveBeenCalledWith(true);
  });
});


describe('MusicGateway revoked room membership', () => {
  it('evicts an already-connected socket when persisted membership is revoked', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(true), canAccessRoom: jest.fn().mockRejectedValue(new NotFoundException('Room not found')) };
    const social = {};
    const gateway = new MusicGateway({} as never, music as never, social as never);
    const publishPresence = jest.spyOn(gateway as any, 'publishPresence').mockResolvedValue(undefined);
    const client = {
      data: { roomIds: new Set(['room-id']) },
      leave: jest.fn().mockResolvedValue(undefined),
    };

    await expect((gateway as any).ensureRoomAccess(client, 'room-id', 'user-id')).resolves.toBe(false);

    expect(client.data.roomIds.has('room-id')).toBe(false);
    expect(client.leave).toHaveBeenCalledWith('room:room-id');
    expect(publishPresence).toHaveBeenCalledWith('room-id');
  });

  it('keeps the socket in the room when persisted membership is valid', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(true), canAccessRoom: jest.fn().mockResolvedValue(true) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const client = {
      data: { roomIds: new Set(['room-id']) },
      leave: jest.fn(),
    };

    await expect((gateway as any).ensureRoomAccess(client, 'room-id', 'user-id')).resolves.toBe(true);
    expect(client.leave).not.toHaveBeenCalled();
  });
});

describe('MusicGateway membership lookup failures', () => {
  it('denies the event without evicting a member when membership lookup fails unexpectedly', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(true), canAccessRoom: jest.fn().mockRejectedValue(new Error('database unavailable')) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const publishPresence = jest.spyOn(gateway as any, 'publishPresence').mockResolvedValue(undefined);
    const client = {
      data: { roomIds: new Set(['room-id']) },
      leave: jest.fn().mockResolvedValue(undefined),
    };

    await expect((gateway as any).ensureRoomAccess(client, 'room-id', 'user-id')).resolves.toBe(false);

    expect(client.data.roomIds.has('room-id')).toBe(true);
    expect(client.leave).not.toHaveBeenCalled();
    expect(publishPresence).not.toHaveBeenCalled();
  });
});

describe('MusicGateway session revocation', () => {
  it('disconnects a socket after its persisted session is revoked', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(false) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const client = {
      data: { userId: 'user-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000 },
      disconnect: jest.fn(),
    };

    await expect((gateway as any).isSocketActive(client)).resolves.toBe(false);
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });
});


describe('MusicGateway stale playback commands', () => {
  it('returns the latest authoritative state when a command loses a version race', async () => {
    const latest = { roomId: '00000000-0000-4000-8000-000000000001', trackId: 'track-b', status: 'PLAYING', version: 8 };
    const music = {
      isSessionActive: jest.fn().mockResolvedValue(true),
      canAccessRoom: jest.fn().mockResolvedValue(true),
      commandPlayback: jest.fn().mockRejectedValue(new ConflictException()),
      getPlayback: jest.fn().mockResolvedValue(latest),
    };
    const social = { throttlePlayback: jest.fn().mockResolvedValue(undefined) };
    const gateway = new MusicGateway({} as never, music as never, social as never);
    const client = {
      data: { userId: 'host-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000, roomIds: new Set(['00000000-0000-4000-8000-000000000001']) },
      disconnect: jest.fn(),
    };

    const result = await gateway.playbackCommand(client as never, {
      roomId: '00000000-0000-4000-8000-000000000001', command: { action: 'NEXT', expectedVersion: 7 },
    });

    expect(result).toMatchObject({ success: false, error: 'STALE_PLAYBACK_STATE', data: latest });
    expect(music.getPlayback).toHaveBeenCalledWith('00000000-0000-4000-8000-000000000001', 'host-id');
  });
});

describe('MusicGateway room-wide playback synchronization', () => {
  it('broadcasts a member pause to every socket in the room', async () => {
    const snapshot = { roomId: '00000000-0000-4000-8000-000000000001', trackId: 'track-a', status: 'PAUSED', version: 4 };
    const music = {
      isSessionActive: jest.fn().mockResolvedValue(true),
      canAccessRoom: jest.fn().mockResolvedValue(true),
      commandPlayback: jest.fn().mockResolvedValue(snapshot),
    };
    const social = { throttlePlayback: jest.fn().mockResolvedValue(undefined) };
    const emit = jest.fn();
    const gateway = new MusicGateway({} as never, music as never, social as never);
    gateway.server = { to: jest.fn().mockReturnValue({ emit }) } as never;
    const roomId = snapshot.roomId;
    const client = {
      data: { userId: 'member-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000, roomIds: new Set([roomId]) },
    };

    const result = await gateway.playbackCommand(client as never, {
      roomId, command: { action: 'PAUSE', expectedVersion: 3 },
    });

    expect(result).toMatchObject({ success: true, data: { status: 'PAUSED', version: 4 } });
    expect(music.commandPlayback).toHaveBeenCalledWith(roomId, 'member-id', expect.objectContaining({ action: 'PAUSE' }));
    expect(gateway.server.to).toHaveBeenCalledWith(`room:${roomId}`);
    expect(emit).toHaveBeenCalledWith('playback:state', expect.objectContaining({ status: 'PAUSED', version: 4 }));
  });
});
