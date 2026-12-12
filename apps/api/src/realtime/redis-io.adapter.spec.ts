import { createServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import { Server } from 'socket.io';
import { io as ioc, type Socket as ClientSocket } from 'socket.io-client';
import { RedisIoAdapter } from './redis-io.adapter';

const redisUrl = process.env.REDIS_URL ?? 'redis://localhost:6379';

async function whenReady(client: Redis) {
  if (client.status === 'ready') return;
  await new Promise<void>((resolve, reject) => {
    client.once('ready', () => resolve());
    client.once('error', reject);
  });
}

async function createClusterNode() {
  const httpServer = createServer();
  const pubClient = new Redis(redisUrl, { maxRetriesPerRequest: null, enableOfflineQueue: false });
  const subClient = pubClient.duplicate();
  await Promise.all([whenReady(pubClient), whenReady(subClient)]);
  const io = new Server(httpServer, {
    adapter: createAdapter(pubClient, subClient),
    transports: ['websocket'],
  });
  io.on('connection', (socket) => {
    socket.on('join', async (target: string, ack?: () => void) => {
      await socket.join(target);
      ack?.();
    });
  });
  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const { port } = httpServer.address() as AddressInfo;
  return {
    io,
    port,
    async close() {
      await new Promise<void>((resolve) => io.close(() => resolve()));
      await Promise.allSettled([pubClient.quit(), subClient.quit()]);
    },
  };
}

function connectClient(port: number) {
  return new Promise<ClientSocket>((resolve, reject) => {
    const socket = ioc(`http://127.0.0.1:${port}`, {
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    socket.once('connect', () => resolve(socket));
    socket.once('connect_error', reject);
  });
}

function joinRoom(socket: ClientSocket, room: string) {
  return new Promise<void>((resolve, reject) => {
    socket.timeout(5_000).emit('join', room, (error?: Error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

describe('Redis Socket.IO adapter', () => {
  it('refuses to create a server before Redis is connected', () => {
    const adapter = new RedisIoAdapter({}, redisUrl);
    expect(() => adapter.createIOServer(0)).toThrow(/not connected/);
  });

  it('delivers room broadcasts across two API instances', async () => {
    const nodeA = await createClusterNode();
    const nodeB = await createClusterNode();
    const room = `room:cross-instance-${Date.now()}`;

    try {
      const clientA = await connectClient(nodeA.port);
      const clientB = await connectClient(nodeB.port);
      await Promise.all([joinRoom(clientA, room), joinRoom(clientB, room)]);

      const received = new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('cross-instance broadcast timed out')), 5_000);
        clientB.once('ping', (payload: string) => {
          clearTimeout(timer);
          resolve(payload);
        });
      });

      nodeA.io.to(room).emit('ping', 'hello-from-A');
      await expect(received).resolves.toBe('hello-from-A');

      clientA.disconnect();
      clientB.disconnect();
    } finally {
      await Promise.allSettled([nodeA.close(), nodeB.close()]);
    }
  }, 20_000);

  it('aggregates room presence across two API instances via fetchSockets', async () => {
    const nodeA = await createClusterNode();
    const nodeB = await createClusterNode();
    const room = `room:presence-${Date.now()}`;

    try {
      const clientA = await connectClient(nodeA.port);
      const clientB = await connectClient(nodeB.port);
      await Promise.all([joinRoom(clientA, room), joinRoom(clientB, room)]);

      const sockets = await nodeA.io.in(room).fetchSockets();
      expect(sockets).toHaveLength(2);

      const presencePayload = { roomId: room, onlineCount: sockets.length };
      const seen = new Promise<typeof presencePayload>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('presence fan-out timed out')), 5_000);
        clientB.once('room:presence', (payload: typeof presencePayload) => {
          clearTimeout(timer);
          resolve(payload);
        });
      });
      nodeA.io.to(room).emit('room:presence', presencePayload);
      await expect(seen).resolves.toEqual(presencePayload);

      clientA.disconnect();
      clientB.disconnect();
    } finally {
      await Promise.allSettled([nodeA.close(), nodeB.close()]);
    }
  }, 20_000);

  it('recovers cross-instance delivery after Redis CLIENT PAUSE ends', async () => {
    const control = new Redis(redisUrl, { maxRetriesPerRequest: null, enableOfflineQueue: false });
    await whenReady(control);
    const nodeA = await createClusterNode();
    const nodeB = await createClusterNode();
    const room = `room:redis-pause-${Date.now()}`;

    try {
      const clientA = await connectClient(nodeA.port);
      const clientB = await connectClient(nodeB.port);
      await Promise.all([joinRoom(clientA, room), joinRoom(clientB, room)]);

      await control.client('PAUSE', 1500, 'WRITE');
      await new Promise((resolve) => setTimeout(resolve, 1600));

      const received = new Promise<string>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('post-pause broadcast timed out')), 8_000);
        clientB.once('ping', (payload: string) => {
          clearTimeout(timer);
          resolve(payload);
        });
      });
      nodeA.io.to(room).emit('ping', 'after-pause');
      await expect(received).resolves.toBe('after-pause');

      clientA.disconnect();
      clientB.disconnect();
    } finally {
      await Promise.allSettled([control.quit(), nodeA.close(), nodeB.close()]);
    }
  }, 30_000);
});
