import { defineConfig, devices } from "@playwright/test";

/**
 * Where the production build is served for the tests.
 *
 * A port of its own, apart from `npm run dev` (5173) and `npm run preview`
 * (4173), so running the suite never collides with a server already open.
 */
const PORT = 4175;
const ORIGIN = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",

  use: {
    baseURL: ORIGIN,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
  ],

  // The suite runs against the production build, served as it ships, not the
  // dev server. The two are different programs where it counts: Vite's dev
  // server builds the stylesheet incrementally, so two Tailwind utilities that
  // collide can come out in the opposite order from the built file, and a
  // layout bug that exists only in the real build looks fine under `npm run
  // dev`. The Filters button covering the search box shipped exactly that way.
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: ORIGIN,
    // Never adopt a server that is already up: it could be last week's build,
    // and a suite that quietly tests stale output is worse than no suite.
    reuseExistingServer: false,
    timeout: 180000,
  },
});
