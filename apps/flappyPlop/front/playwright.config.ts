import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  timeout: 75000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: process.env.FLAPPY_BROWSER_URL || "http://127.0.0.1:5190",
    locale: "en-US",
    viewport: { width: 960, height: 540 },
    actionTimeout: 10000,
    launchOptions: {
      executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome",
      args: ["--no-sandbox", "--disable-dev-shm-usage"]
    },
    screenshot: "only-on-failure"
  },
  outputDir: "artifacts/playwright"
});
