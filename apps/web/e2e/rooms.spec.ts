import { expect, test, type Page } from "@playwright/test";

const email = () => `rooms-${crypto.randomUUID()}@example.com`;
const password = "JamRoom-browser-test-2026";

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
  await createRoom(page, "Browser test listening room");
  await expect(page.getByRole("heading", { name: "Browser test listening room" })).toBeVisible();
  await page.goto("/rooms");
  await expect(page.getByRole("heading", { name: "Browser test listening room" })).toBeVisible();
});

test("private room is created with an invite control for its host", async ({ page }) => {
  await register(page);
  await createRoom(page, "Private browser room", true);
  await expect(page.getByText("PRIVATE ROOM")).toBeVisible();
  await expect(page.getByRole("button", { name: /Create invite link/ })).toBeVisible();
});

test("invitee can register and accept a private room invitation", async ({ page, browser }) => {
  await register(page);
  await createRoom(page, "Invitation acceptance room", true);
  await page.getByRole("button", { name: /Create invite link/ }).click();

  const inviteUrl = await page.getByLabel("Invitation link").inputValue();
  expect(inviteUrl).toMatch(/^http:\/\/127\.0\.0\.1:3000\/invite\/[A-Za-z0-9_-]+$/);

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
    await expect(invitee.getByRole("heading", { name: "Invitation acceptance room" })).toBeVisible();
  } finally {
    await inviteContext.close();
  }
});

test("host can edit room settings and delete the room", async ({ page }) => {
  await register(page);
  await createRoom(page, "Room before edit");

  await page.getByRole("button", { name: "Edit room" }).click();
  await page.getByLabel("Room name").fill("Room after edit");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Room after edit" })).toBeVisible();

  await page.getByRole("button", { name: "Delete room" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Delete room" }).click();
  await expect(page).toHaveURL(/\/rooms$/);
});

test("room host can upload audio and add it to the shared queue", async ({ page }) => {
  await register(page);
  await createRoom(page, "Music upload test room");
  const roomId = page.url().split("/").pop();
  await page.goto(`/rooms/${roomId}/music`);

  await expect(page.getByRole("heading", { name: "Room music" })).toBeVisible();
  await page.getByPlaceholder("Track title").fill("Playwright sample track");
  await page.getByLabel("Audio file").setInputFiles({
    name: "sample.mp3",
    mimeType: "audio/mpeg",
    buffer: Buffer.from("ID3playwright-test-audio"),
  });
  await page.getByLabel(/I own this audio/).check();
  await page.getByRole("button", { name: "Upload audio" }).click();

  await expect(page.getByText("Playwright sample track")).toBeVisible();
  await page.getByRole("button", { name: "Add Playwright sample track to queue" }).click();
  await expect(page.getByText("Playwright sample track").nth(1)).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { name: "Room music" })).toBeVisible();
  await expect(page.getByText("Playwright sample track").nth(1)).toBeVisible();
});
