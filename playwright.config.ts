import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3100);

/** Browser walkthroughs owned by Antigravity live in tests/e2e/*.spec.ts. */
export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Chrome on Windows holds the page still while the speakers start: up to 10 seconds on a busy laptop.
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.BASE_URL ?? `http://localhost:${port}`,
    // No film: the snow never holds still, and recording it slowed the tests until they failed.
    trace: { mode: "retain-on-failure", screenshots: false },
    actionTimeout: 15_000,
    ...(process.env.CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } : {}),
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "tv", use: { viewport: { width: 1280, height: 720 } } },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `pnpm dev --port ${port}`,
        url: `http://localhost:${port}/api/health`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
