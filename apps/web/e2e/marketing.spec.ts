import { expect, test } from "@playwright/test";

test("home and blog marketing pages render with fallback content", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /Explore the rooms|Browse every room|Get started/i }).first()).toBeVisible();

  await page.goto("/blog");
  await expect(page.getByRole("heading", { name: /Listening notes/i })).toBeVisible();
  await page.getByRole("link", { name: /Why listening rooms still matter/i }).click();
  await expect(page).toHaveURL(/\/blog\/why-listening-rooms-still-matter/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Why listening rooms still matter");
});

test("sitemap and robots are publicly available", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const sitemapBody = await sitemap.text();
  expect(sitemapBody).toContain("/blog");
  expect(sitemapBody).toContain("/about");

  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  const robotsBody = await robots.text();
  expect(robotsBody).toContain("Sitemap:");
  expect(robotsBody).toContain("Disallow: /api/");
});
