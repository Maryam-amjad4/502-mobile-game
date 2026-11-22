import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 600000,
  reporter: "list",
  outputDir: "test-results/browser",
  use: {
    channel: "msedge",
    headless: true,
    viewport: { width: 390, height: 844 },
    video: "on",
  },
  webServer: {
    command: "npm run web -- --offline --port 8081",
    url: "http://localhost:8081",
    reuseExistingServer: true,
    timeout: 60000,
  },
});
