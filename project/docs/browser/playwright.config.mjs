// The built manual's browser spec, run by the product suite (the repository's test command builds
// the manual fresh and passes the output's absolute path in HIELO_MANUAL_DIR). The manual is served
// read-only on its own loopback port; a busy port fails the run instead of reusing whatever
// holds it. Development uses desktop Chromium. Release also uses Firefox and WebKit.
import { defineConfig, devices } from '@playwright/test';
import { isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserProfile } from '../../scripts/browser-profile.mjs';

function parsePort(raw, fallback) {
  if (raw === undefined || raw === '') return fallback;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`HIELO_MANUAL_PORT must be an integer port (got ${raw})`);
  }
  return port;
}

const PORT = parsePort(process.env.HIELO_MANUAL_PORT, 4797);
const { engines } = browserProfile();
const manual = process.env.HIELO_MANUAL_DIR;
if (manual === undefined || !isAbsolute(manual)) {
  throw new Error('HIELO_MANUAL_DIR must name the built manual by its absolute path');
}

export default defineConfig({
  testDir: '.',
  testMatch: /\.spec\.mjs$/,
  forbidOnly: true,
  retries: 0,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}/` },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    // WebKit at most three at a time: with the default worker count (nine on an 18-core
    // machine) WebKit pages on the overview stop answering mouse input mid-test, while one or
    // three workers pass the same tests in a fraction of the time (2026-11-25, Playwright 1.65.1).
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, workers: 3 },
  ].filter(({ name }) => engines.includes(name)),
  webServer: {
    command: `node serve.mjs "${manual}" ${PORT}`,
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    url: `http://127.0.0.1:${PORT}/index.html`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
