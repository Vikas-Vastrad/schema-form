import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 15000,
  use: {
    baseURL: "http://localhost:4200",
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  webServer: {
    command: "npm start",
    url: "http://localhost:4200",
    reuseExistingServer: true,
  },
});
