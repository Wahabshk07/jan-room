import { MusicGateway } from './music.gateway';

describe('MusicGateway connection authentication', () => {
  it('disconnects a socket without an access token', async () => {
    const jwt = { verifyAsync: jest.fn() };
    const music = {};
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
