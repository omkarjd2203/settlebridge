import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  webServer: {
    command: "npm run start -- -p 3000",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: false,
    env: {
      AI_LIVE_ENABLED: "false",
      AI_TESTER_ENABLED: "false",
      AI_TESTER_ACCESS_CODE: "",
      AI_HOSTED_REVIEW_ENABLED: "false",
      GROQ_API_KEY: "",
      UPSTASH_REDIS_REST_TOKEN: "",
      UPSTASH_REDIS_REST_URL: "",
      AI_REVIEW_ACCESS_CODE: "",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
  use: {
    baseURL: "http://127.0.0.1:3000",
    channel: process.env.BROWSER_CHANNEL || undefined,
  },
  projects: [
    { name: "phone", use: { viewport: { width: 360, height: 800 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 920 } } },
  ],
});
