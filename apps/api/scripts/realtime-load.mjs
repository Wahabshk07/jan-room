#!/usr/bin/env node
/**
 * Authenticated Socket.IO smoke: join, chat fan-out, reconnect rejoin.
 * Usage:
 *   ACCESS_TOKEN=... ROOM_ID=... pnpm --filter @orpheo/api exec node ./scripts/realtime-load.mjs
 * Optional: BASE_URL=http://127.0.0.1:4000 CLIENTS=4
 */
import { io } from 'socket.io-client';

const baseUrl = (process.env.BASE_URL || 'http://127.0.0.1:4000').replace(/\/$/, '');
const token = process.env.ACCESS_TOKEN;
const roomId = process.env.ROOM_ID;
const clients = Math.max(2, Number(process.env.CLIENTS || 2));

if (!token || !roomId) {
  console.error('ACCESS_TOKEN and ROOM_ID are required');
  process.exit(1);
}

function connect(label) {
  return new Promise((resolve, reject) => {
    const socket = io(`${baseUrl}/music`, {
      auth: { token },
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    const timer = setTimeout(() => reject(new Error(`${label} connect timeout`)), 10_000);
    socket.once('connect', () => {
      clearTimeout(timer);
      resolve(socket);
    });
    socket.once('connect_error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

function ask(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(10_000).emit(event, payload, (error, response) => {
      if (error) reject(error);
      else resolve(response);
    });
  });
}

const sockets = [];
try {
  for (let i = 0; i < clients; i += 1) {
    sockets.push(await connect(`client-${i}`));
  }

  const joins = await Promise.all(sockets.map((socket) => ask(socket, 'room:join', { roomId })));
  if (joins.some((result) => !result?.success)) {
    throw new Error(`room:join failed: ${JSON.stringify(joins)}`);
  }

  const listener = sockets[0];
  const sender = sockets[1];
  const expected = `load-smoke-${Date.now()}`;
  const messagePromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('chat fan-out timeout')), 10_000);
    listener.once('chat:message', (message) => {
      clearTimeout(timer);
      resolve(message);
    });
  });

  const sendResult = await ask(sender, 'chat:send', { roomId, content: expected });
  if (!sendResult?.success) throw new Error(`chat:send failed: ${JSON.stringify(sendResult)}`);
  const message = await messagePromise;
  if (message?.content !== expected) {
    throw new Error(`unexpected chat payload: ${JSON.stringify(message)}`);
  }

  listener.disconnect();
  const reconnected = await connect('reconnect');
  sockets[0] = reconnected;
  const rejoin = await ask(reconnected, 'room:join', { roomId });
  if (!rejoin?.success) throw new Error(`reconnect room:join failed: ${JSON.stringify(rejoin)}`);
  if (!rejoin.data?.playback || !Array.isArray(rejoin.data?.messages)) {
    throw new Error('reconnect snapshot missing playback or messages');
  }

  console.log(JSON.stringify({
    ok: true,
    baseUrl,
    roomId,
    clients,
    chatFanOut: 'ok',
    reconnect: 'ok',
  }));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  for (const socket of sockets) socket.disconnect();
}
