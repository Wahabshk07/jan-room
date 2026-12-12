import { expect, test } from "@playwright/test";
import { attachProductionGates } from "./helpers";

const uniqueEmail = () => `orpheo-${crypto.randomUUID()}@example.com`;
const password = "Orpheo-browser-test-2026";

test("visitor can register, keep a session after reload, sign out, and log back in", async ({ page }) => {
  const gates = attachProductionGates(page);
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
  gates.assertClean();
});

test("login shows a useful error for invalid credentials", async ({ page }) => {
  const gates = attachProductionGates(page);
  await page.goto("/login");
  await page.getByLabel("Email address").fill(uniqueEmail());
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page.getByText("Email or password is incorrect", { exact: true })).toBeVisible();
  gates.assertClean();
});

test("login submit stays disabled while a request is in flight", async ({ page }) => {
  const gates = attachProductionGates(page);
  let release!: () => void;
  const barrier = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/bff/auth/login", async (route) => {
    await barrier;
    await route.continue();
  });
  await page.goto("/login");
  await page.getByLabel("Email address").fill(uniqueEmail());
  await page.getByLabel("Password", { exact: true }).fill(password);
  const submit = page.getByRole("button", { name: "Log in" });
  await submit.click();
  await expect(submit).toBeDisabled();
  release();
  await expect(page.getByRole("alert")).toBeVisible();
  gates.assertClean();
});


test("visitor can request a password reset link without exposing account status", async ({ page }) => {
  await page.route("**/api/bff/auth/forgot-password", route => route.fulfill({
    status: 201,
    contentType: "application/json",
    body: JSON.stringify({ message: "If an account exists for that email, a password reset link has been sent." }),
  }));
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL("/forgot-password");
  await page.getByLabel("Email address").fill("listener@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status")).toContainText("If an account exists");
});
