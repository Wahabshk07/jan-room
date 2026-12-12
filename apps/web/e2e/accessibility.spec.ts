import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { attachProductionGates } from "./helpers";

test.describe("automated accessibility gates", () => {
  test("login and register pass axe serious/critical checks", async ({ page }) => {
    const gates = attachProductionGates(page);
    for (const path of ["/login", "/register"] as const) {
      await page.goto(path);
      const results = await new AxeBuilder({ page })
        .exclude("nextjs-portal")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
      expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
    }
    gates.assertClean();
  });

  test("rooms discovery is keyboard reachable after login", async ({ page }) => {
    test.skip(test.info().project.name === "mobile-chrome", "Desktop keyboard focus check");
    const gates = attachProductionGates(page);
    const email = `a11y-${crypto.randomUUID()}@example.com`;
    await page.goto("/register");
    await page.getByLabel("Display name").fill("A11y Listener");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("Orpheo-browser-test-2026");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL("/");

    await page.goto("/rooms");
    await expect(page.getByRole("heading", { name: /Explore rooms/i })).toBeVisible();
    await expect(page.getByText(/rooms? to explore|No rooms yet|No matching rooms/i).first()).toBeVisible();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .exclude("nextjs-portal")
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    const serious = results.violations.filter((item) => item.impact === "serious" || item.impact === "critical");
    expect(serious, JSON.stringify(serious, null, 2)).toEqual([]);
    gates.assertClean();
  });
});
