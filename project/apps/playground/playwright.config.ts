import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { browserProfile } from '../../scripts/browser-profile.mjs';

// Browser tests run against a fresh build of the playground served on its own loopback port.
// They never connect to, stop or restart a preview server the operator may be running on the
// playground's usual port; a busy test port fails the run instead of reusing whatever holds it.
function parsePort(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw === '') return fallback;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`HIELO_E2E_PORT must be an integer port (got ${raw})`);
  }
  return port;
}

const PORT = parsePort(process.env.HIELO_E2E_PORT, 4796);
const CACHE_TAG = process.env.HIELO_E2E_CACHE ?? String(PORT);
const OUT_DIR = `node_modules/.cache/e2e-build-${CACHE_TAG}`;
const SSR_DIR = `node_modules/.cache/e2e-ssr-${CACHE_TAG}`;
const vite = fileURLToPath(new URL('../../node_modules/.bin/vite', import.meta.url));
const profile = browserProfile();

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: true,
  retries: 0,
  fullyParallel: true,
  reporter: [['list']],
  // Screenshot comparisons: animations stopped and no caret. A pixel differs when its colour
  // moves past 0.05 (a theme token changed by about 16 levels fails; 8 passes), and an image
  // fails past 0.2% of its pixels; calibrated in the manual's visual baselines page.
  // Baselines carry the platform in their names.
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      threshold: 0.05,
      maxDiffPixelRatio: 0.002,
    },
  },
  use: { baseURL: `http://127.0.0.1:${PORT}/` },
  // Development uses desktop Chromium. Release adds the locked Firefox, WebKit and touch.
  // Screenshot baselines and touch run in Chromium only: touch in its own phone-sized project
  // with a coarse pointer, and the screenshots once per platform rather than per engine (the
  // manual's Accessibility Report says what each engine covers). Timing budgets gate only in the
  // serial Chromium run on a recorded profile; elsewhere they print. The release witness, which
  // packs and runs the release tarballs, runs once, in Chromium.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore:
        profile.name === 'release' ? /touch\.spec\.ts$/ : [/(touch|release)\.spec\.(ts|mjs)$/],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
      testIgnore: [/(touch|visual)\.spec\.ts$/, /release\.spec\.mjs$/],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
      testIgnore: [/(touch|visual)\.spec\.ts$/, /release\.spec\.mjs$/],
      // At most three WebKit workers, as for the manual's browser tests: with the default count on
      // a loaded machine WebKit pages stop answering mouse input mid-test, while three pass the
      // same tests (2026-11-25, Playwright 1.65.1).
      workers: 3,
    },
    { name: 'touch', use: { ...devices['Pixel 7'] }, testMatch: /touch\.spec\.ts$/ },
  ].filter(({ name }) => (name === 'touch' ? profile.touch : profile.engines.includes(name))),
  webServer: {
    // The client build includes the hydration page; the server build renders its probe into
    // it. Each step must succeed before the preview starts.
    command: [
      `env HIELO_HYDRATION_FIXTURE=1 "${vite}" build --outDir ${OUT_DIR} --emptyOutDir --logLevel warn`,
      `"${vite}" build --ssr src/hydration/server.ts --outDir ${SSR_DIR} --emptyOutDir --logLevel warn`,
      `node scripts/render-hydration.mjs ${SSR_DIR} ${OUT_DIR}`,
      `"${vite}" preview --outDir ${OUT_DIR} --host 127.0.0.1 --port ${PORT} --strictPort`,
    ].join(' && '),
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
