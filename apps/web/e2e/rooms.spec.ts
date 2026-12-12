import { expect, test, type Page } from "@playwright/test";
import { io, type Socket } from "socket.io-client";

const email = () => `rooms-${crypto.randomUUID()}@example.com`;
const password = "Orpheo-browser-test-2026";
const roomName = (label: string) => `${label} ${crypto.randomUUID().slice(0, 8)}`;

test.beforeEach(({}, testInfo) => {
  if (testInfo.project.name !== "mobile-chrome") return;
  // Socket concurrency and file-upload hitboxes are covered on desktop; mobile proves create/discover/invite UI.
  if (/upload|NEXT commands|presence counts/i.test(testInfo.title)) {
    test.skip(true, "Desktop-only coverage");
  }
});

async function register(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Display name").fill("Room Creator");
  await page.getByLabel("Email address").fill(email());
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByTestId("account-name")).toBeVisible();
}

async function createRoom(page: Page, name: string, privateRoom = false) {
  await page.goto("/rooms/new");
  await page.getByPlaceholder("e.g. Late night frequencies").fill(name);
  if (privateRoom) {
    await page.getByRole("button", { name: /By invitation/ }).click();
  }
  await page.getByRole("button", { name: "Create listening room" }).click();
  await expect(page).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
}

test("member can create a public room and discover it", async ({ page }) => {
  await register(page);
  const name = roomName("Browser test listening room");
  await createRoom(page, name);
  await expect(page.getByRole("heading", { name, exact: true }).first()).toBeVisible();
  await page.goto("/rooms");
  await expect(page.getByRole("heading", { name, exact: true }).first()).toBeVisible();
});

test("private room is created with an invite control for its host", async ({ page }) => {
  await register(page);
  await createRoom(page, roomName("Private browser room"), true);
  await expect(page.getByText("PRIVATE ROOM")).toBeVisible();
  await expect(page.getByRole("button", { name: /Create invite link/ })).toBeVisible();
});

test("invitee can register and accept a private room invitation", async ({ page, browser }) => {
  await register(page);
  const name = roomName("Invitation acceptance room");
  await createRoom(page, name, true);
  await page.getByRole("button", { name: /Create invite link/ }).click();

  const inviteUrl = await page.getByLabel("Invitation link").inputValue();
  expect(inviteUrl).toMatch(/^https?:\/\/[^/]+\/invite\/[A-Za-z0-9_-]+$/);

  const inviteContext = await browser.newContext();
  const invitee = await inviteContext.newPage();
  try {
    const invitePath = new URL(inviteUrl).pathname;
    await invitee.goto(`${new URL(inviteUrl).origin}/register?next=${encodeURIComponent(invitePath)}`);
    await invitee.getByLabel("Display name").fill("Invited Listener");
    await invitee.getByLabel("Email address").fill(email());
    await invitee.getByLabel("Password", { exact: true }).fill(password);
    await invitee.getByRole("button", { name: "Create account" }).click();
    await expect(invitee).toHaveURL(/\/invite\/[A-Za-z0-9_-]+$/);
    await invitee.getByRole("button", { name: "Accept invitation" }).click();
    await expect(invitee).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
    await expect(invitee.getByRole("heading", { name, exact: true }).first()).toBeVisible();
  } finally {
    await inviteContext.close();
  }
});

test("host can edit room settings and delete the room", async ({ page }) => {
  await register(page);
  await createRoom(page, roomName("Room before edit"));
  const edited = roomName("Room after edit");

  await page.getByRole("button", { name: "Edit room" }).click();
  await page.getByLabel("Room name").fill(edited);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: edited, exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Delete room" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Delete room" }).click();
  await expect(page).toHaveURL(/\/rooms$/);
});

test("room host can upload audio and add it to the shared queue", async ({ page }) => {
  await register(page);
  await createRoom(page, roomName("Music upload test room"));
  const roomId = page.url().split("/").pop();
  await page.goto(`/rooms/${roomId}/music`);

  await expect(page.getByRole("heading", { name: "Room music" })).toBeVisible();
  await page.getByPlaceholder("Track title").fill("Playwright sample track");
  await page.getByLabel("Audio file").setInputFiles({
    name: "sample.mp3",
    mimeType: "audio/mpeg",
    buffer: Buffer.from("ID3playwright-test-audio"),
  });
  await page.getByLabel(/I own this audio/).check({ force: true });
  await page.getByRole("button", { name: "Upload audio" }).click();

  await expect(page.getByText("Playwright sample track")).toBeVisible();
  await page.getByRole("button", { name: "Add Playwright sample track to queue" }).click();
  await expect(page.getByText("Playwright sample track").nth(1)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Room music" })).toBeVisible();
  await expect(page.getByText("Playwright sample track").nth(1)).toBeVisible();
});

test("late join, competing socket NEXT commands, and reconnect converge on one playback snapshot", async ({ request }) => {
  const api = process.env.PLAYWRIGHT_API_URL ?? "http://127.0.0.1:4000";
  const register = async (label: string) => {
    const response = await request.post(`${api}/api/v1/auth/register`, {
      data: { email: `socket-${crypto.randomUUID()}@example.com`, password, displayName: label },
    });
    expect(response.ok()).toBeTruthy();
    return (await response.json()).accessToken as string;
  };
  const hostToken = await register("Playback Host");
  const listenerToken = await register("Late Listener");
  const roomResponse = await request.post(`${api}/api/v1/rooms`, {
    headers: { Authorization: `Bearer ${hostToken}` },
    data: { name: "Socket playback consistency room", visibility: "PUBLIC", capacity: 5 },
  });
  expect(roomResponse.ok()).toBeTruthy();
  const roomId = (await roomResponse.json()).id as string;

  const upload = await request.post(`${api}/api/v1/music/uploads`, {
    headers: { Authorization: `Bearer ${hostToken}` },
    multipart: {
      title: "Socket race track",
      licenseConfirmed: "true",
      file: { name: "socket-race.mp3", mimeType: "audio/mpeg", buffer: Buffer.from("ID3socket-playback-test") },
    },
  });
  expect(upload.ok()).toBeTruthy();
  const trackId = (await upload.json()).id as string;
  const membership = await request.post(`${api}/api/v1/rooms/${roomId}/join`, {
    headers: { Authorization: `Bearer ${listenerToken}` },
  });
  expect(membership.ok()).toBeTruthy();
  const queued = await request.post(`${api}/api/v1/rooms/${roomId}/queue`, {
    headers: { Authorization: `Bearer ${hostToken}` },
    data: { trackId },
  });
  expect(queued.ok()).toBeTruthy();

  const connect = (token: string): Promise<Socket> => new Promise((resolve, reject) => {
    const socket = io(`${api}/music`, { auth: { token }, transports: ["websocket"], timeout: 10_000 });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
  let hostSocket: Socket | undefined;
  let competingHostSocket: Socket | undefined;
  let listenerSocket: Socket | undefined;
  try {
    hostSocket = await connect(hostToken);
    const joined = await hostSocket.emitWithAck("room:join", { roomId });
    expect(joined.success).toBe(true);
    const started = await hostSocket.emitWithAck("playback:command", {
      roomId, command: { action: "PLAY", expectedVersion: joined.data.playback.version },
    });
    expect(started.success).toBe(true);

    listenerSocket = await connect(listenerToken);
    const lateJoin = await listenerSocket.emitWithAck("room:join", { roomId });
    expect(lateJoin.success).toBe(true);
    expect(lateJoin.data.playback).toMatchObject({
      trackId: started.data.trackId,
      version: started.data.version,
      status: started.data.status,
    });

    competingHostSocket = await connect(hostToken);
    const competingJoin = await competingHostSocket.emitWithAck("room:join", { roomId });
    expect(competingJoin.success).toBe(true);
    const nextVersion = started.data.version as number;
    const receivedStatePromise = new Promise<Record<string, unknown>>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Listener did not receive authoritative playback state")), 5_000);
      listenerSocket?.once("playback:state", state => {
        clearTimeout(timeout);
        resolve(state);
      });
    });
    const competing = await Promise.all([
      hostSocket.emitWithAck("playback:command", { roomId, command: { action: "NEXT", expectedVersion: nextVersion } }),
      competingHostSocket.emitWithAck("playback:command", { roomId, command: { action: "NEXT", expectedVersion: nextVersion } }),
    ]);
    expect(competing.filter(result => result.success)).toHaveLength(1);
    expect(competing.filter(result => result.error === "STALE_PLAYBACK_STATE")).toHaveLength(1);

    const receivedState = await receivedStatePromise;
    expect(receivedState.version).toBe(nextVersion + 1);

    // Repeated transport loss should always recover from the authoritative server snapshot.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      listenerSocket.disconnect();
      await new Promise<void>((resolve, reject) => {
        listenerSocket?.once("connect", () => resolve());
        listenerSocket?.once("connect_error", reject);
        listenerSocket?.connect();
      });
      const rejoined = await listenerSocket.emitWithAck("room:join", { roomId });
      expect(rejoined.success).toBe(true);
      expect(rejoined.data.playback).toMatchObject({
        version: receivedState.version,
        trackId: receivedState.trackId,
        status: receivedState.status,
      });
    }
  } finally {
    hostSocket?.disconnect();
    competingHostSocket?.disconnect();
    listenerSocket?.disconnect();
  }
});

test("presence counts unique users across tabs and survives a single-tab disconnect", async ({ request }) => {
  const api = process.env.PLAYWRIGHT_API_URL ?? "http://127.0.0.1:4000";
  const register = async (label: string) => {
    const response = await request.post(`${api}/api/v1/auth/register`, {
      data: { email: `presence-${crypto.randomUUID()}@example.com`, password, displayName: label },
    });
    expect(response.ok()).toBeTruthy();
    return (await response.json()).accessToken as string;
  };
  const hostToken = await register("Multi-tab Host");
  const listenerToken = await register("Presence Listener");
  const roomResponse = await request.post(`${api}/api/v1/rooms`, {
    headers: { Authorization: `Bearer ${hostToken}` },
    data: { name: "Multi-tab presence room", visibility: "PUBLIC", capacity: 5 },
  });
  expect(roomResponse.ok()).toBeTruthy();
  const roomId = (await roomResponse.json()).id as string;
  const membership = await request.post(`${api}/api/v1/rooms/${roomId}/join`, {
    headers: { Authorization: `Bearer ${listenerToken}` },
  });
  expect(membership.ok()).toBeTruthy();

  const connect = (token: string): Promise<Socket> => new Promise((resolve, reject) => {
    const socket = io(`${api}/music`, { auth: { token }, transports: ["websocket"], timeout: 10_000 });
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
  });
  const nextPresence = (socket: Socket) => new Promise<{ onlineCount: number }>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Presence update was not broadcast")), 5_000);
    socket.once("room:presence", (presence: { onlineCount: number }) => {
      clearTimeout(timeout);
      resolve(presence);
    });
  });

  let hostTabOne: Socket | undefined;
  let hostTabTwo: Socket | undefined;
  let listenerSocket: Socket | undefined;
  try {
    hostTabOne = await connect(hostToken);
    await hostTabOne.emitWithAck("room:join", { roomId });
    hostTabTwo = await connect(hostToken);
    const tabTwoPresence = nextPresence(hostTabOne);
    const tabTwoJoined = await hostTabTwo.emitWithAck("room:join", { roomId });
    expect(tabTwoJoined.success).toBe(true);
    expect(await tabTwoPresence).toMatchObject({ onlineCount: 1 });

    listenerSocket = await connect(listenerToken);
    const listenerPresence = nextPresence(hostTabOne);
    const listenerJoined = await listenerSocket.emitWithAck("room:join", { roomId });
    expect(listenerJoined.success).toBe(true);
    expect(await listenerPresence).toMatchObject({ onlineCount: 2 });

    const afterFirstTabLeaves = Promise.all([nextPresence(hostTabTwo), nextPresence(listenerSocket)]);
    hostTabOne.disconnect();
    expect(await afterFirstTabLeaves).toEqual([
      expect.objectContaining({ onlineCount: 2 }),
      expect.objectContaining({ onlineCount: 2 }),
    ]);

    const afterLastHostTabLeaves = nextPresence(listenerSocket);
    hostTabTwo.disconnect();
    expect(await afterLastHostTabLeaves).toMatchObject({ onlineCount: 1 });
  } finally {
    hostTabOne?.disconnect();
    hostTabTwo?.disconnect();
    listenerSocket?.disconnect();
  }
});
