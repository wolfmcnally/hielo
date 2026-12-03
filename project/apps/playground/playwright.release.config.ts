import { defineConfig, devices } from '@playwright/test';

// Standalone config for the release tarball witness (`release.spec.mjs`), which packs and serves
// its own built consumer apps on an ephemeral port and does not need the playground webServer.
export default defineConfig({
  testDir: 'e2e',
  testMatch: /release\.spec\.mjs$/,
  forbidOnly: true,
  retries: 0,
  fullyParallel: false,
  reporter: [['list']],
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
