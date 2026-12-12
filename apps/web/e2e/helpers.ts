import { expect, type Page } from "@playwright/test";

/** Fail the test if the page throws or logs a critical console error. */
export function attachProductionGates(page: Page) {
  const failures: string[] = [];
  page.on("pageerror", (error) => {
    failures.push(`pageerror: ${error.message}`);
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    // Expected HTTP failures and browser noise are not production defects.
    if (/Download the React DevTools|favicon|net::ERR_|Failed to load resource:.*(401|403|404|422)/i.test(text)) return;
    failures.push(`console.error: ${text}`);
  });
  return {
    assertClean() {
      expect(failures, failures.join("\n")).toEqual([]);
    },
  };
}
