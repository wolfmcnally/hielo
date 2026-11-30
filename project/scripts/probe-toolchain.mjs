// Loads every named development dependency and runs every recurring tool once.
// bin/setup runs this after a frozen install; any failure is a setup failure.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { browserProfile } from './browser-profile.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(new URL('../package.json', import.meta.url));
const { engines } = browserProfile();
if (process.argv[2] === '--install') {
  const result = spawnSync(
    `${root}node_modules/.bin/playwright`,
    ['install', '--only-shell', '--no-remove', ...engines],
    { stdio: 'inherit' },
  );
  if (result.error) console.error(result.error.message);
  process.exit(result.status ?? 1);
}

const modules = [
  '@axe-core/playwright',
  '@changesets/cli/package.json',
  '@eslint/js',
  '@playwright/test',
  '@sveltejs/package/package.json',
  '@sveltejs/vite-plugin-svelte',
  'axe-core',
  'eslint',
  'eslint-plugin-svelte',
  'globals',
  'prettier',
  'prettier-plugin-svelte',
  'svelte/compiler',
  'svelte-check/package.json',
  'typescript',
  'typescript-eslint',
  'vite',
  'vitest/config',
];
for (const name of modules) {
  if (name.endsWith('/package.json')) {
    require(name);
  } else {
    await import(require.resolve(name));
  }
}

const tools = [
  ['tsc', '--version'],
  ['eslint', '--version'],
  ['prettier', '--version'],
  ['vitest', '--version'],
  ['vite', '--version'],
  ['svelte-check', '--version'],
  ['svelte-package', '--help'],
  ['changeset', '--version'],
  ['playwright', '--version'],
];
for (const [tool, flag] of tools) {
  const result = spawnSync(`${root}node_modules/.bin/${tool}`, [flag], { stdio: 'ignore' });
  if (result.status !== 0) {
    console.error(`PROBE FAIL ${tool} ${flag} (exit ${result.status ?? result.signal})`);
    process.exit(1);
  }
}
// The browser suite's engines: launching each proves its installed build matches Playwright.
const playwright = require('@playwright/test');
for (const engine of engines) {
  try {
    const browser = await playwright[engine].launch();
    await browser.close();
  } catch (error) {
    console.error(`PROBE FAIL ${engine} launch: ${error.message.split('\n')[0]}`);
    process.exit(1);
  }
}

console.log(`PROBE PASS ${modules.length} modules, ${tools.length} tools, ${engines.join(', ')}`);
