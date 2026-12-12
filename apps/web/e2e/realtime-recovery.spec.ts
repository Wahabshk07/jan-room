import { expect, test, type APIRequestContext } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { resolve } from "node:path";
import { io, type Socket } from "socket.io-client";

const password = "Orpheo-recovery-test-2026";
const api = "http://127.0.0.1:4001";
const email = () => `recovery-${crypto.randomUUID()}@example.com`;

async function startApi(): Promise<ChildProcess> {
  const child = spawn(process.execPath, [resolve(process.cwd(), "../api/dist/main.js")], {
    cwd: process.cwd(),
    env: { ...process.env, API_PORT: "4001" },
    stdio: "ignore",
  });
  try {
    await expect.poll(async () => {
      try { return (await fetch(`${api}/api/v1/health`)).status; } catch { return 0; }
    }, { timeout: 30_000 }).toBe(200);
    return child;
  } catch (error) {
    child.kill("SIGTERM");
    throw error;
  }
}

async function stopApi(child: ChildProcess) {
  if (child.exitCode !== null || child.signalCode !== null) return;
  await new Promise<void>(resolve => {
    const force = setTimeout(() => child.kill("SIGKILL"), 5_000);
    child.once("exit", () => {
      clearTimeout(force);
      resolve();
    });
    child.kill("SIGTERM");
  });
}

async function register(request: APIRequestContext, label: string) {
  const response = await request.post(`${api}/api/v1/auth/register`, {
    data: { email: email(), password, displayName: label },
  });
  expect(response.status()).toBe(201);
  return (await response.json()).accessToken as string;
}

function connect(token: string): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(`${api}/music`, { auth: { token }, transports: ["websocket"], timeout: 10_000 });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
}

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name === "mobile-chrome", "API process recovery is viewport-independent");
});

test("room queue, playback and chat recover after the API process restarts", async ({ request }) => {
  test.setTimeout(90_000);
  let server = await startApi();
  let socket: Socket | undefined;
  try {
    const token = await register(request, "Restart Recovery Host");
    const auth = { Authorization: `Bearer ${token}` };
    const room = await request.post(`${api}/api/v1/rooms`, { headers: auth, data: { name: "Restart recovery", visibility: "PUBLIC", capacity: 5 } });
    expect(room.status()).toBe(201);
    const roomId = (await room.json()).id as string;
    const upload = await request.post(`${api}/api/v1/music/uploads`, {
      headers: auth,
      multipart: { title: "Persisted track", licenseConfirmed: "true", file: { name: "persisted.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("ID3restart-recovery") } },
    });
    expect(upload.status()).toBe(201);
    const trackId = (await upload.json()).id as string;
    expect((await request.post(`${api}/api/v1/rooms/${roomId}/queue`, { headers: auth, data: { trackId } })).status()).toBe(201);
    const playback = await request.post(`${api}/api/v1/rooms/${roomId}/playback`, { headers: auth, data: { action: "PLAY", expectedVersion: 0 } });
    expect(playback.status()).toBe(201);
    const state = await playback.json();
    expect((await request.post(`${api}/api/v1/rooms/${roomId}/messages`, { headers: auth, data: { content: "Survives an API restart" } })).status()).toBe(201);

    socket = await connect(token);
    const before = await socket.emitWithAck("room:join", { roomId });
    expect(before.success).toBe(true);
    await stopApi(server);
    server = await startApi();

    socket.disconnect();
    socket = await connect(token);
    const after = await socket.emitWithAck("room:join", { roomId });
    expect(after.success).toBe(true);
    expect(after.data.queue.some((item: { track: { id: string } }) => item.track.id === trackId)).toBe(true);
    expect(after.data.playback).toMatchObject({ trackId, status: state.status, version: state.version });
    expect(after.data.messages.some((message: { content: string }) => message.content === "Survives an API restart")).toBe(true);
  } finally {
    socket?.disconnect();
    await stopApi(server);
  }
});

test("room sockets survive a concurrent reconnect storm without losing room access", async ({ request }) => {
  test.setTimeout(90_000);
  const server = await startApi();
  try {
  const hostToken = await register(request, "Reconnect Stress Host");
  const hostAuth = { Authorization: `Bearer ${hostToken}` };
  const room = await request.post(`${api}/api/v1/rooms`, { headers: hostAuth, data: { name: "Reconnect stress", visibility: "PUBLIC", capacity: 20 } });
  expect(room.status()).toBe(201);
  const roomId = (await room.json()).id as string;
  const tokens = await Promise.all(Array.from({ length: 12 }, (_, index) => register(request, `Reconnect Listener ${index}`)));
  for (const token of tokens) {
    const joined = await request.post(`${api}/api/v1/rooms/${roomId}/join`, { headers: { Authorization: `Bearer ${token}` } });
    expect(joined.status(), await joined.text()).toBe(201);
  }

  const sockets: Socket[] = [];
  try {
    for (const token of tokens) sockets.push(await connect(token));
    for (let attempt = 0; attempt < 3; attempt++) {
      sockets.forEach(socket => socket.disconnect());
      await Promise.all(sockets.map(async (socket, index) => {
        await new Promise<void>((resolve, reject) => {
          socket.once("connect", resolve);
          socket.once("connect_error", reject);
          socket.connect();
        });
        const joined = await socket.emitWithAck("room:join", { roomId });
        expect(joined.success, `listener ${index} failed reconnect cycle ${attempt + 1}`).toBe(true);
      }));
    }
  } finally {
    sockets.forEach(socket => socket.disconnect());
  }
  } finally {
    await stopApi(server);
  }
});
