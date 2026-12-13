import { test, expect } from "@playwright/test";

/**
 * The suite is only worth running if it is looking at what ships.
 *
 * playwright.config.ts serves the production build rather than the dev server,
 * because the two disagree about layout: the dev server builds its stylesheet
 * incrementally, so colliding Tailwind utilities can resolve the other way round
 * from the built file. Nothing stops a later edit from pointing the config back
 * at `npm run dev` to make the suite faster, and nothing would then fail loudly.
 * This does.
 */
test.describe("Served build", () => {
  test("is the production bundle, not the dev server", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("project-grid")).toBeVisible();

    // Vite's dev server injects its HMR client into every page; a build never does.
    await expect(page.locator('script[src*="@vite/client"]')).toHaveCount(0);

    // A build ships its CSS as one hashed file under /assets. The dev server
    // delivers it as <style> tags injected at runtime.
    await expect(
      page.locator('link[rel="stylesheet"][href^="/assets/"]'),
    ).toHaveCount(1);
  });
});
