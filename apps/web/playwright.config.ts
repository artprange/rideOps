import { defineConfig, devices } from "@playwright/test";

if (
  process.env.RIDEOPS_E2E !== "1" ||
  process.env.NODE_ENV !== "test" ||
  process.env.POSTGRES_HOST !== "127.0.0.1" ||
  process.env.POSTGRES_PORT !== "55432" ||
  process.env.POSTGRES_DB !== "rideops_e2e" ||
  process.env.POSTGRES_USER !== "rideops_e2e" ||
  process.env.PORT !== "3100" ||
  process.env.WEB_ORIGIN !== "http://127.0.0.1:5174" ||
  !process.env.POSTGRES_PASSWORD ||
  !process.env.DEMO_PASSWORD
) {
  throw new Error(
    "Run npm run test:browser from the repository root to start the isolated environment.",
  );
}

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 30_000,

  expect: {
    timeout: 10_000,
  },

  reporter: [
    ["list"],
    ["html", { open: "never" }],
  ],

  use: {
    baseURL: "http://127.0.0.1:5174",
    locale: "en-US",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],

  webServer: [
    {
      command: "node ../api/dist/main.js",
      url: "http://127.0.0.1:3100/health/ready",
      reuseExistingServer: false,
      timeout: 60_000,
      gracefulShutdown: {
        signal: "SIGTERM",
        timeout: 5_000,
      },
    },
    {
      command: "npm run dev -- --config vite.e2e.config.ts",
      url: "http://127.0.0.1:5174",
      reuseExistingServer: false,
      timeout: 60_000,
      gracefulShutdown: {
        signal: "SIGTERM",
        timeout: 5_000,
      },
    },
  ],
});