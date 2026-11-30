// Regenerates the Linux screenshot baselines in the lockfile-pinned Playwright image: the
// workspace is copied (read-only mount, no node_modules) into a container for linux/amd64,
// installed from the lockfile there, and the profile's screenshot cases run with
// update-snapshots; only the `*-linux.png` images come back. Needs Docker; the gate
// never does. Usage: pnpm --filter @hielo/playground baselines:linux [--check]
// With --check it regenerates nothing: each capture runs twice against the committed images.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserProfile } from '../../../scripts/browser-profile.mjs';

const playground = fileURLToPath(new URL('..', import.meta.url));
const workspace = join(playground, '..', '..');
const out = join(playground, 'node_modules', '.cache', 'linux-baselines');

function fail(message) {
  console.error(`linux-baselines: ${message}`);
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(join(workspace, 'package.json'), 'utf8'));
const playwright = manifest.devDependencies?.['@playwright/test'];
const pnpm = /^pnpm@(\d+\.\d+\.\d+)$/.exec(manifest.packageManager ?? '')?.[1];
if (playwright === undefined || pnpm === undefined) {
  fail('the workspace manifest pins neither @playwright/test nor pnpm');
}

const check = process.argv.includes('--check');
const profile = browserProfile();
const run = [
  `HIELO_BROWSER_PROFILE=${profile.name} pnpm exec playwright test`,
  '--project=chromium e2e/visual.spec.ts',
  ...(profile.touch ? ['--project=touch e2e/touch.spec.ts'] : []),
  check ? '--repeat-each=2' : '--update-snapshots',
  '--reporter=line',
].join(' ');
const inside = [
  'set -euo pipefail',
  'mkdir -p /work',
  'tar -C /in --exclude=node_modules --exclude=test-results -cf - . | tar -C /work -xf -',
  'cd /work',
  `npm install --global --force pnpm@${pnpm} >/dev/null`,
  'CI=1 pnpm install --frozen-lockfile --reporter=silent',
  'cd apps/playground',
  run,
  ...(check ? [] : ["cd e2e && find . -name '*-linux.png' | tar -cf - -T - | tar -C /out -xf -"]),
].join('\n');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
execFileSync(
  'docker',
  [
    'run',
    '--rm',
    '--platform',
    'linux/amd64',
    '--ipc=host',
    '-v',
    `${workspace}:/in:ro`,
    '-v',
    `${out}:/out`,
    `mcr.microsoft.com/playwright:v${playwright}-noble`,
    'bash',
    '-c',
    inside,
  ],
  { stdio: 'inherit' },
);
if (check) {
  console.log('linux-baselines: every capture matched twice');
  process.exit(0);
}

// Copy back the Linux images only, into the same snapshot folders.
function images(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? images(path) : name.endsWith('-linux.png') ? [path] : [];
  });
}
const found = images(out);
if (found.length === 0) {
  fail('the container produced no Linux images');
}
for (const image of found) {
  const target = join(playground, 'e2e', relative(out, image));
  mkdirSync(dirname(target), { recursive: true });
  cpSync(image, target);
}
console.log(`linux-baselines: ${found.length} images written`);
