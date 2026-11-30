import { expect, test } from "@playwright/test";

const email = () => `rooms-${crypto.randomUUID()}@example.com`;
const password = "JamRoom-browser-test-2026";

async function register(page: import("@playwright/test").Page) {
  await page.goto("/register");
  await page.getByLabel("Display name").fill("Room Creator");
  await page.getByLabel("Email address").fill(email());
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByTestId("account-name")).toBeVisible();
}

test("member can create a public room and discover it", async ({ page }) => {
  await register(page);
  await page.goto("/rooms/new");
  await page.getByPlaceholder("e.g. Late night frequencies").fill("Browser test listening room");
  await page.getByPlaceholder("What are we listening to?").fill("A room created by Playwright.");
  await page.getByRole("button", { name: "Create room" }).click();

  await expect(page).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
  await expect(page.getByRole("heading", { name: "Browser test listening room" })).toBeVisible();
  await page.goto("/rooms");
  await expect(page.getByRole("heading", { name: "Browser test listening room" })).toBeVisible();
});

test("private room is created with an invite control for its host", async ({ page }) => {
  await register(page);
  await page.goto("/rooms/new");
  await page.getByPlaceholder("e.g. Late night frequencies").fill("Private browser room");
  await page.getByRole("button", { name: "Private Invite link required" }).click();
  await page.getByRole("button", { name: "Create room" }).click();

  await expect(page).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
  await expect(page.getByText("PRIVATE ROOM")).toBeVisible();
  await expect(page.getByRole("button", { name: /Create invite link/ })).toBeVisible();
});

test("invitee can register and accept a private room invitation", async ({ page, browser }) => {
  await register(page);
  await page.goto("/rooms/new");
  await page.getByPlaceholder("e.g. Late night frequencies").fill("Invitation acceptance room");
  await page.getByRole("button", { name: /Private/ }).click();
  await page.getByRole("button", { name: "Create room" }).click();
  await expect(page).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
  await page.getByRole("button", { name: /Create invite link/ }).click();

  const inviteText = await page.getByText(/Invite copied:/).textContent();
  const inviteUrl = inviteText?.replace("Invite copied:", "").trim();
  expect(inviteUrl).toMatch(/^http:\/\/127\.0\.0\.1:3000\/invite\/[A-Za-z0-9_-]+$/);

  const inviteContext = await browser.newContext();
  const invitee = await inviteContext.newPage();
  try {
    const invitePath = new URL(inviteUrl!).pathname;
    await invitee.goto(`${new URL(inviteUrl!).origin}/register?next=${encodeURIComponent(invitePath)}`);
    await invitee.getByLabel("Display name").fill("Invited Listener");
    await invitee.getByLabel("Email address").fill(email());
    await invitee.getByLabel("Password").fill(password);
    await invitee.getByRole("button", { name: "Create account" }).click();
    await expect(invitee).toHaveURL(/\/invite\/[A-Za-z0-9_-]+$/);
    await invitee.getByRole("button", { name: "Accept invitation" }).click();
    await expect(invitee).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
    await expect(invitee.getByRole("heading", { name: "Invitation acceptance room" })).toBeVisible();
  } finally {
    await inviteContext.close();
  }
});


test("room host can upload audio and add it to the shared queue", async ({ page }) => {
  await register(page);
  await page.goto("/rooms/new");
  await page.getByPlaceholder("e.g. Late night frequencies").fill("Music upload test room");
  await page.getByRole("button", { name: "Create room" }).click();
  await expect(page).toHaveURL(/\/rooms\/[0-9a-f-]+$/);
  const roomUrl = page.url();
  const roomId = roomUrl.split("/").pop();
  await page.goto(`/rooms/${roomId}/music`);

  await expect(page.getByRole("heading", { name: "Room music" })).toBeVisible();
  await page.getByPlaceholder("Track title").fill("Playwright sample track");
  await page.locator("#audio-upload").setInputFiles({
    name: "sample.mp3",
    mimeType: "audio/mpeg",
    buffer: Buffer.from("ID3playwright-test-audio"),
  });
  await page.getByLabel(/I own this audio/).check();
  await page.getByRole("button", { name: "Upload audio" }).click();

  await expect(page.getByText("Playwright sample track")).toBeVisible();
  await page.getByRole("button", { name: "Add Playwright sample track to queue" }).click();
  await expect(page.getByText("Playwright sample track").nth(1)).toBeVisible();
});
