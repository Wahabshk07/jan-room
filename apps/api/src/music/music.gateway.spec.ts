import { ConflictException, NotFoundException } from '@nestjs/common';
import { Server } from 'socket.io';
import { MusicGateway } from './music.gateway';

type GatewayClient = Parameters<MusicGateway['handleConnection']>[0];

function createClient(value: Record<string, unknown>): GatewayClient {
  return value as unknown as GatewayClient;
}

function attachServer(gateway: MusicGateway, fetchSockets = jest.fn().mockResolvedValue([])) {
  const emit = jest.fn();
  gateway.server = {
    fetchSockets,
    in: jest.fn().mockReturnValue({ fetchSockets }),
    to: jest.fn().mockReturnValue({ emit }),
  } as unknown as Server;
  return { emit, fetchSockets };
}

describe('MusicGateway connection authentication', () => {
  it('disconnects a socket without an access token', async () => {
    const jwt = { verifyAsync: jest.fn() };
    const music = { isSessionActive: jest.fn() };
    const gateway = new MusicGateway(jwt as never, music as never, {} as never);
    const client = createClient({
      handshake: { auth: {} },
      disconnect: jest.fn(),
      data: {},
    });
    await gateway.handleConnection(client);
    expect(client.disconnect).toHaveBeenCalledWith(true);
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('disconnects a socket when the token is invalid', async () => {
    const jwt = { verifyAsync: jest.fn().mockRejectedValue(new Error('bad token')) };
    const gateway = new MusicGateway(jwt as never, {} as never, {} as never);
    const client = createClient({
      handshake: { auth: { token: 'invalid' } },
      disconnect: jest.fn(),
      data: {},
    });
    await gateway.handleConnection(client);
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('checks the persisted session before accepting a validly signed token', async () => {
    const jwt = { verifyAsync: jest.fn().mockResolvedValue({
      sub: '00000000-0000-4000-8000-000000000001',
      sid: '00000000-0000-4000-8000-000000000002',
      exp: Math.floor(Date.now() / 1000) + 60,
    }) };
    const music = { isSessionActive: jest.fn().mockResolvedValue(false) };
    const gateway = new MusicGateway(jwt as never, music as never, {} as never);
    const client = createClient({
      handshake: { auth: { token: 'valid-signed-token' } },
      disconnect: jest.fn(),
      data: {},
    });

    await gateway.handleConnection(client);

    expect(music.isSessionActive).toHaveBeenCalledWith(
      '00000000-0000-4000-8000-000000000002',
      '00000000-0000-4000-8000-000000000001',
    );
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });
});

describe('MusicGateway session revocation', () => {
  it('disconnects a socket after its persisted session is revoked', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(false) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const client = createClient({
      data: { userId: 'user-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000 },
      disconnect: jest.fn(),
    });

    await expect(gateway['isSocketActive'](client)).resolves.toBe(false);
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });

  it('sweeps idle sockets and disconnects sessions revoked after room join', async () => {
    const revoked = createClient({
      data: { userId: 'user-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000 },
      disconnect: jest.fn(),
    });
    const active = createClient({
      data: { userId: 'active-user', sessionId: 'active-session', expiresAt: Date.now() + 60_000 },
      disconnect: jest.fn(),
    });
    const music = { isSessionActive: jest.fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const { fetchSockets } = attachServer(gateway, jest.fn().mockResolvedValue([revoked, active]));

    await gateway.sweepInactiveSessions();

    expect(fetchSockets).toHaveBeenCalledTimes(1);
    expect(revoked.disconnect).toHaveBeenCalledWith(true);
    expect(active.disconnect).not.toHaveBeenCalled();
  });

  it('fails closed when the session store cannot validate a socket', async () => {
    const music = { isSessionActive: jest.fn().mockRejectedValue(new Error('database unavailable')) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const client = createClient({
      data: { userId: 'user-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000 },
      disconnect: jest.fn(),
    });

    await expect(gateway['isSocketActive'](client)).resolves.toBe(false);
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });
});

describe('MusicGateway revoked room membership', () => {
  it('evicts an already-connected socket when persisted membership is revoked', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(true), canAccessRoom: jest.fn().mockRejectedValue(new NotFoundException('Room not found')) };
    const social = {};
    const gateway = new MusicGateway({} as never, music as never, social as never);
    const { emit } = attachServer(gateway);
    const client = createClient({
      data: { roomIds: new Set(['room-id']) },
      leave: jest.fn().mockResolvedValue(undefined),
    });

    await expect(gateway['ensureRoomAccess'](client, 'room-id', 'user-id')).resolves.toBe(false);

    expect(client.data.roomIds.has('room-id')).toBe(false);
    expect(client.leave).toHaveBeenCalledWith('room:room-id');
    expect(emit).toHaveBeenCalledWith('room:presence', expect.objectContaining({ roomId: 'room-id' }));
  });

  it('keeps the socket in the room when persisted membership is valid', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(true), canAccessRoom: jest.fn().mockResolvedValue(true) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const client = createClient({
      data: { roomIds: new Set(['room-id']) },
      leave: jest.fn(),
    });

    await expect(gateway['ensureRoomAccess'](client, 'room-id', 'user-id')).resolves.toBe(true);
    expect(client.leave).not.toHaveBeenCalled();
  });
});

describe('MusicGateway membership lookup failures', () => {
  it('denies the event without evicting a member when membership lookup fails unexpectedly', async () => {
    const music = { isSessionActive: jest.fn().mockResolvedValue(true), canAccessRoom: jest.fn().mockRejectedValue(new Error('database unavailable')) };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const { emit } = attachServer(gateway);
    const client = createClient({
      data: { roomIds: new Set(['room-id']) },
      leave: jest.fn().mockResolvedValue(undefined),
    });

    await expect(gateway['ensureRoomAccess'](client, 'room-id', 'user-id')).resolves.toBe(false);

    expect(client.data.roomIds.has('room-id')).toBe(true);
    expect(client.leave).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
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
    const client = createClient({
      data: { userId: 'host-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000, roomIds: new Set(['00000000-0000-4000-8000-000000000001']) },
      disconnect: jest.fn(),
    });

    const result = await gateway.playbackCommand(client, {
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
    const gateway = new MusicGateway({} as never, music as never, social as never);
    const { emit } = attachServer(gateway);
    const roomId = snapshot.roomId;
    const client = createClient({
      data: { userId: 'member-id', sessionId: 'session-id', expiresAt: Date.now() + 60_000, roomIds: new Set([roomId]) },
    });

    const result = await gateway.playbackCommand(client, {
      roomId, command: { action: 'PAUSE', expectedVersion: 3 },
    });

    expect(result).toMatchObject({ success: true, data: { status: 'PAUSED', version: 4 } });
    expect(music.commandPlayback).toHaveBeenCalledWith(roomId, 'member-id', expect.objectContaining({ action: 'PAUSE' }));
    expect(gateway.server.to).toHaveBeenCalledWith(`room:${roomId}`);
    expect(emit).toHaveBeenCalledWith('playback:state', expect.objectContaining({ status: 'PAUSED', version: 4 }));
  });
});


describe('MusicGateway room presence lifecycle', () => {
  it('removes a socket from a room when the client explicitly leaves', async () => {
    const gateway = new MusicGateway({} as never, { isSessionActive: jest.fn().mockResolvedValue(true) } as never, {} as never);
    const { emit } = attachServer(gateway);
    const client = createClient({
      data: {
        userId: 'user-id',
        sessionId: 'session-id',
        expiresAt: Date.now() + 60_000,
        roomIds: new Set(['00000000-0000-4000-8000-000000000001']),
      },
      leave: jest.fn().mockResolvedValue(undefined),
    });

    await expect(gateway.leaveRoom(client, { roomId: '00000000-0000-4000-8000-000000000001' })).resolves.toEqual({ success: true });

    expect(client.data.roomIds.has('00000000-0000-4000-8000-000000000001')).toBe(false);
    expect(client.leave).toHaveBeenCalledWith('room:00000000-0000-4000-8000-000000000001');
    expect(emit).toHaveBeenCalledWith('room:presence', expect.objectContaining({ roomId: '00000000-0000-4000-8000-000000000001', onlineCount: 0 }));
  });

  it('evicts sockets whose persisted room membership was revoked during the sweep', async () => {
    const client = createClient({
      data: {
        userId: 'user-id',
        sessionId: 'session-id',
        expiresAt: Date.now() + 60_000,
        roomIds: new Set(['00000000-0000-4000-8000-000000000001']),
      },
      disconnect: jest.fn(),
      leave: jest.fn().mockResolvedValue(undefined),
    });
    const music = {
      isSessionActive: jest.fn().mockResolvedValue(true),
      canAccessRoom: jest.fn().mockRejectedValue(new NotFoundException('Membership revoked')),
    };
    const gateway = new MusicGateway({} as never, music as never, {} as never);
    const { fetchSockets, emit } = attachServer(gateway, jest.fn().mockResolvedValue([client]));

    await gateway.sweepInactiveSessions();

    expect(fetchSockets).toHaveBeenCalled();
    expect(client.data.roomIds.has('00000000-0000-4000-8000-000000000001')).toBe(false);
    expect(client.leave).toHaveBeenCalledWith('room:00000000-0000-4000-8000-000000000001');
    expect(emit).toHaveBeenCalledWith('room:presence', expect.objectContaining({ roomId: '00000000-0000-4000-8000-000000000001' }));
  });
});
