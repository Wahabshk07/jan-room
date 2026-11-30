import { expect, test } from "@playwright/test";

const uniqueEmail = () => `jam-room-${crypto.randomUUID()}@example.com`;
const password = "JamRoom-browser-test-2026";

test("visitor can register, keep a session after reload, sign out, and log back in", async ({ page }) => {
  const email = uniqueEmail();

  await page.goto("/register");
  await page.getByLabel("Display name").fill("Browser Listener");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByTestId("account-name")).toHaveText("Browser Listener");

  await page.reload();
  await expect(page.getByTestId("account-name")).toHaveText("Browser Listener");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();

  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByTestId("account-name")).toHaveText("Browser Listener");
});

test("login shows a useful error for invalid credentials", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(uniqueEmail());
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page.getByText("Email or password is incorrect", { exact: true })).toBeVisible();
});
