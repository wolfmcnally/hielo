// The release witness: the release tarballs, built once, installed offline into a fresh copy of
// each example application, type-checked strictly, built, and run in Chromium; then the
// manual's generated chapters compared with the packed declarations and the changesets.
// Chromium only (the config's other projects ignore this file): it witnesses distribution, not
// the browser matrix. It sets no time limit: packing and two installs and builds take what they
// take.
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

import { catalog } from '../../../docs/examples/catalog.mjs';
import { apiReport } from '../../../scripts/api-report.mjs';
import { productionRefusals } from '../../../scripts/check-production-deps.mjs';
import {
  API_REPORT,
  DEFAULT_VERSION,
  files,
  RELEASE_NOTES,
  releaseNotes,
} from '../../../scripts/release.mjs';

const PROJECT = fileURLToPath(new URL('../../../', import.meta.url));
const VERSION = DEFAULT_VERSION;
// Agua comes from the npm registry at the exact version Hielo pins; the workspace lock holds
// each package's integrity.
const AGUA_VERSION = '0.1.0';
const AGUA_NAMES = ['@wolfmcnally/color', '@wolfmcnally/istring', '@wolfmcnally/numeric'];
// Build output an example may hold from a local run; never copied into a fresh consumer.
const GENERATED = new Set(['node_modules', '.svelte-kit', 'build', 'dist']);

function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8' });
  if (result.error !== undefined || result.status !== 0) {
    throw new Error(
      `${[command, ...args].join(' ')} in ${cwd} failed (${result.error?.message ?? `exit ${result.status}`})\n${result.stdout}${result.stderr}`,
    );
  }
  return result.stdout;
}

// The pnpm the test runner was started by (the workspace's pinned one); never another on PATH.
function pnpm(args, cwd, env) {
  const exec = process.env.npm_execpath;
  if (exec === undefined) {
    throw new Error('run through the workspace test script (npm_execpath is unset)');
  }
  const all = ['--dir', cwd, ...args];
  return /\.[cm]?js$/.test(exec)
    ? run(process.execPath, [exec, ...all], cwd, env)
    : run(exec, all, cwd, env);
}

let scratch;
let release;
const tarballs = {};

test.describe.configure({ mode: 'serial' });

test.beforeAll(() => {
  test.setTimeout(0);
  scratch = realpathSync(mkdtempSync(join(tmpdir(), 'hielo-release-witness-')));
  pnpm(['run', '--silent', 'release:pack', '--', '--version', VERSION, '--out', scratch], PROJECT);
  release = join(scratch, VERSION);
  for (const name of readdirSync(release).filter((file) => file.endsWith('.tgz'))) {
    tarballs[name.includes('hielo-core-') ? '@wolfmcnally/hielo-core' : '@wolfmcnally/hielo'] =
      name;
  }
  expect(Object.keys(tarballs).sort()).toEqual(['@wolfmcnally/hielo', '@wolfmcnally/hielo-core']);
});

test.afterAll(() => {
  if (scratch !== undefined) rmSync(scratch, { recursive: true, force: true });
});

/** The workspace lockfile with only `importer`, renamed to the root importer `.`. */
function projectedLock(importer) {
  const text = readFileSync(join(PROJECT, 'pnpm-lock.yaml'), 'utf8');
  const start = text.lastIndexOf('\nimporters:\n') + '\nimporters:\n'.length;
  const end = text.indexOf('\npackages:\n', start);
  const blocks = text.slice(start, end).split(/\n(?= {2}\S[^\n]*:\n)/);
  const kept = blocks.find((block) => block.trimStart().startsWith(`${importer}:\n`));
  expect(kept, `the workspace lock has ${importer}`).toBeDefined();
  return `${text.slice(0, start)}\n${kept.replace(`${importer}:`, '.:').replace(/^\n+/, '  ').trimEnd()}\n${text.slice(end)}`;
}

/**
 * A lockfile's records, `{ importers, packages, snapshots }`, each a map from its key to the
 * record's exact text: pnpm's fixed layout, top-level sections with two-space keys.
 */
function lockRecords(text) {
  const main = text.slice(text.lastIndexOf('\n---\n') + 1);
  const records = {};
  for (const [, section, body] of main.matchAll(/^(\w+):\n((?:\n| {2}.*\n)*)/gm)) {
    // Other sections (settings, overrides) hold one-line values, not records.
    if (!['importers', 'packages', 'snapshots'].includes(section)) continue;
    records[section] = {};
    for (const entry of body.split(/\n(?= {2}\S)/)) {
      const [first, ...rest] = entry.replace(/^\n+/, '').trimEnd().split('\n');
      if (first === '') continue;
      const key = /^ {2}(.+?):(?: \{\})?$/.exec(first)[1];
      // `optional: true` says how this project reaches the record (only through optional
      // edges), not what was resolved; a record left with no fields is written `{}`.
      const fields = rest.filter((line) => line !== '    optional: true');
      records[section][key] =
        fields.length === 0 ? `  ${key}: {}` : [`  ${key}:`, ...fields].join('\n');
    }
  }
  return records;
}

const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};

/** A static file server on a loopback port the kernel picks, for a build output directory. */
async function serve(directory) {
  const server = createServer((request, response) => {
    const path = normalize(
      join(directory, decodeURIComponent(new URL(request.url, 'http://x').pathname)),
    );
    const file = path.endsWith(sep) ? join(path, 'index.html') : path;
    if (!file.startsWith(directory + sep) || !existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    response.end(readFileSync(file));
  });
  await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done));
  return {
    url: `http://127.0.0.1:${server.address().port}/`,
    stop: () => new Promise((done) => server.close(done)),
  };
}

const PROBE = `import { ResourceTable, Button, type ResourceTableProps } from '@wolfmcnally/hielo';
import type { MenuItem, MenuProps, TooltipProps, TruncatedTextProps } from '@wolfmcnally/hielo';
import { AdaptiveColor, Color } from '@wolfmcnally/color';
import { IString } from '@wolfmcnally/istring';
import { createResourceCollection } from '@wolfmcnally/hielo/state';
import { validateHierarchy } from '@wolfmcnally/hielo-core';
import '@wolfmcnally/hielo/theme.css';
import '@wolfmcnally/hielo/layout.css';
import type { ComponentProps } from 'svelte';
type Table = ComponentProps<typeof ResourceTable>;
export const label: Table['label'] = 'Files';
// @ts-expect-error not a prop of Button
export const bad: ComponentProps<typeof Button> = { notAProp: 1 };
// @ts-expect-error not a public entry point
export const deep = import('@wolfmcnally/hielo/dist/index.js');
// @ts-expect-error the old package name is gone, with no alias
export const old = import('@hielo/svelte');
const title = new IString('Forecast');
const blue = Color.from8Bit(9, 105, 218);
export const translated: TruncatedTextProps = { text: title };
export const regular: TruncatedTextProps = { text: 'Forecast' };
export const tooltip: TooltipProps['text'] = title;
export const swatch: MenuProps['swatch'] = new AdaptiveColor(blue, blue);
export const item: MenuItem = { id: 'blue', text: 'Blue', swatch: blue };
// @ts-expect-error a raw serialized object is not an Agua instance
export const dto: TruncatedTextProps = { text: { variants: { 'en-US': 'Forecast' } } };
// @ts-expect-error the trigger cannot include both swatch and icon
export const invalidSwatch: MenuProps = { label: 'Inks', items: [], onItemClick() {}, icon: 'check', swatch: blue };
export type Probe = ResourceTableProps<{ readonly id: string }>;
export { createResourceCollection, validateHierarchy };
`;
const probeConfig = (module, moduleResolution) =>
  JSON.stringify({
    compilerOptions: {
      strict: true,
      noEmit: true,
      skipLibCheck: false,
      verbatimModuleSyntax: true,
      noUncheckedSideEffectImports: true,
      target: 'ES2022',
      module,
      moduleResolution,
      types: [],
    },
    files: ['release-probe.ts'],
  });

for (const example of ['vite-svelte', 'sveltekit']) {
  test(`the ${example} example installs, type-checks, builds and runs from the tarballs`, async ({
    browser,
  }) => {
    test.setTimeout(0);
    const app = join(scratch, example);
    // The example's inputs only: no node_modules, .svelte-kit or build output comes along.
    cpSync(join(PROJECT, 'examples', example), app, {
      recursive: true,
      filter: (path) => !GENERATED.has(basename(path)),
    });
    expect(existsSync(join(app, 'package.json'))).toBe(true);
    if (example === 'sveltekit') {
      const routes = join(app, 'src/routes');
      cpSync(
        new URL('./packed-locale-probe.svelte', import.meta.url),
        join(routes, 'PackedLocaleProbe.svelte'),
      );
      const page = join(routes, '+page.svelte');
      const source = readFileSync(page, 'utf8');
      expect(source.match(/<script lang="ts">/g)).toHaveLength(1);
      expect(source.match(/<\/main>/g)).toHaveLength(1);
      writeFileSync(
        page,
        source
          .replace(
            '<script lang="ts">',
            '<script lang="ts">\n  import PackedLocaleProbe from "./PackedLocaleProbe.svelte";',
          )
          .replace('</main>', '  <PackedLocaleProbe />\n</main>'),
      );
    } else {
      const src = join(app, 'src');
      writeFileSync(join(src, 'CopiedTooltip.svelte'), catalog.Tooltip.variants.Default);
      writeFileSync(
        join(src, 'CopiedTruncatedText.svelte'),
        catalog.TruncatedText.variants.Default,
      );
      const page = join(src, 'App.svelte');
      const source = readFileSync(page, 'utf8');
      expect(source.match(/<script lang="ts">/g)).toHaveLength(1);
      expect(source.match(/<\/main>/g)).toHaveLength(1);
      writeFileSync(
        page,
        source
          .replace(
            '<script lang="ts">',
            '<script lang="ts">\n  import CopiedTooltip from "./CopiedTooltip.svelte";\n  import CopiedTruncatedText from "./CopiedTruncatedText.svelte";',
          )
          .replace(
            '</main>',
            '  <section aria-label="Copied examples"><CopiedTooltip /><CopiedTruncatedText /></section>\n</main>',
          ),
      );
    }
    mkdirSync(join(app, 'vendor'));
    const manifest = JSON.parse(readFileSync(join(app, 'package.json'), 'utf8'));
    manifest.dependencies = {};
    for (const [name, file] of Object.entries(tarballs)) {
      cpSync(join(release, file), join(app, 'vendor', file));
      manifest.dependencies[name] = `file:./vendor/${file}`;
    }
    // The probe and the copied examples import Agua themselves, at the version Hielo pins.
    for (const name of AGUA_NAMES) manifest.dependencies[name] = AGUA_VERSION;
    writeFileSync(join(app, 'package.json'), JSON.stringify(manifest, null, 2));
    // Hielo's dependency on Core resolves to the caller's local archive. A release-age exception
    // the workspace records for a registry pin applies to the same pin here.
    const workspaceSettings = readFileSync(join(PROJECT, 'pnpm-workspace.yaml'), 'utf8');
    const ageExceptions =
      /^minimumReleaseAgeExclude:\n(?: {2}- .*\n)+/m.exec(workspaceSettings)?.[0] ?? '';
    writeFileSync(
      join(app, 'pnpm-workspace.yaml'),
      `overrides:\n  '@wolfmcnally/hielo>@wolfmcnally/hielo-core': file:./vendor/${tarballs['@wolfmcnally/hielo-core']}\n${ageExceptions}`,
    );
    writeFileSync(join(app, 'pnpm-lock.yaml'), projectedLock(`examples/${example}`));

    await test.step('installs offline, keeping every locked resolution', () => {
      const store = pnpm(['store', 'path'], PROJECT).trim();
      // Every registry entry is the workspace lock's own, already checked against pnpm's release
      // age and trust policies when it was locked; --trust-lockfile reuses them from the store
      // without fetching their metadata again, and the comparison below refuses any record the
      // workspace lock does not hold.
      pnpm(['install', '--offline', '--trust-lockfile', '--store-dir', store], app);
      // Every record the install wrote is the workspace lock's own, byte for byte (version, peer
      // context, dependencies, integrity), except the records of the two local tarballs.
      const installed = lockRecords(readFileSync(join(app, 'pnpm-lock.yaml'), 'utf8'));
      const workspace = lockRecords(readFileSync(join(PROJECT, 'pnpm-lock.yaml'), 'utf8'));
      const localHielo = (key) =>
        Object.entries(tarballs).some(([name, file]) =>
          key.replace(/^'/, '').startsWith(`${name}@file:vendor/${file}`),
        );
      for (const section of ['packages', 'snapshots']) {
        for (const [key, record] of Object.entries(installed[section])) {
          if (localHielo(key)) continue;
          expect(record, `${section} ${key}`).toBe(workspace[section][key]);
        }
      }
      // Edges the example's workspace importer does not declare: the two archives and Agua.
      const localNames = new Set([...Object.keys(tarballs), ...AGUA_NAMES]);
      const importer = (record) =>
        record
          .split(/\n(?= {6}\S)/)
          .filter((edge) => !localNames.has(/^ {6}'?([^':]+)'?:/.exec(edge)?.[1]))
          .slice(1)
          .join('\n');
      expect(importer(installed.importers['.'])).toBe(
        importer(workspace.importers[`examples/${example}`]),
      );
      const top = (name) => realpathSync(join(app, 'node_modules', name));
      for (const name of Object.keys(tarballs)) {
        expect(
          top(name).startsWith(join(app, 'node_modules') + sep),
          `${name} at ${top(name)}`,
        ).toBe(true);
        expect(JSON.parse(readFileSync(join(top(name), 'package.json'), 'utf8')).version).toBe(
          VERSION,
        );
      }
      // The Core that hielo resolves, from its own installed directory, is the same one.
      const fromSvelte = realpathSync(join(dirname(top('@wolfmcnally/hielo')), 'hielo-core'));
      expect(fromSvelte, 'one installed @wolfmcnally/hielo-core').toBe(
        top('@wolfmcnally/hielo-core'),
      );

      const fromHielo = createRequire(join(top('@wolfmcnally/hielo'), 'package.json'));
      const caller = createRequire(join(app, 'package.json'));
      const zodManifests = new Set();
      for (const name of AGUA_NAMES) {
        const entry = caller.resolve(name);
        expect(entry.startsWith(top(name) + sep), `${name} caller entry`).toBe(true);
        expect(JSON.parse(readFileSync(join(top(name), 'package.json'), 'utf8')).version).toBe(
          AGUA_VERSION,
        );
        expect(installed.packages[`'${name}@${AGUA_VERSION}'`], `${name} registry lock`).toContain(
          'integrity: sha512-',
        );
        if (name !== '@wolfmcnally/numeric') {
          expect(fromHielo.resolve(name), `one installed instance of ${name}`).toBe(entry);
        }
        zodManifests.add(createRequire(entry).resolve('zod/package.json'));
      }
      const fromColor = createRequire(caller.resolve('@wolfmcnally/color'));
      expect(
        fromColor.resolve('@wolfmcnally/numeric'),
        'Color uses the caller’s Numeric peer',
      ).toBe(caller.resolve('@wolfmcnally/numeric'));
      expect(zodManifests.size, 'one installed Zod across the Agua suite').toBe(1);
      expect(JSON.parse(readFileSync([...zodManifests][0], 'utf8')).version).toBe('4.1.5');
      expect(productionRefusals(Object.keys(tarballs).map(top), app)).toEqual([]);
    });

    await test.step('type-checks strictly under Bundler and Node16 resolution', () => {
      writeFileSync(join(app, 'release-probe.ts'), PROBE);
      writeFileSync(join(app, 'tsconfig.bundler.json'), probeConfig('ESNext', 'Bundler'));
      writeFileSync(join(app, 'tsconfig.node16.json'), probeConfig('Node16', 'Node16'));
      pnpm(['exec', 'tsc', '-p', 'tsconfig.bundler.json'], app);
      // Node16 reads the .ts probe as ESM: the example's package.json says "type": "module".
      pnpm(['exec', 'tsc', '-p', 'tsconfig.node16.json'], app);
      pnpm(['run', 'check:example'], app);
    });

    const output = join(app, example === 'sveltekit' ? 'build' : 'dist');
    await test.step('builds', () => {
      const env =
        example === 'sveltekit' ? { ...process.env, TZ: 'America/New_York' } : process.env;
      pnpm(['run', 'build:example'], app, env);
      if (example === 'sveltekit') {
        // The static adapter's published page holds all three views, rendered before any script.
        const html = readFileSync(join(output, 'index.html'), 'utf8');
        expect(html.match(/<table /g)?.length, 'the flat table and the hierarchical table').toBe(2);
        for (const fragment of [
          'role="treegrid"',
          'role="tree"',
          'Files',
          'Folder table',
          'Folder tree',
          'alpha.csv',
          'Hierarchy valid',
        ]) {
          expect(html, fragment).toContain(fragment);
        }
      }
    });

    if (example === 'vite-svelte') {
      await test.step('builds the isolated CSS, state/Core and Hebrew entry points', () => {
        cpSync(
          new URL('./packed-entry-closure.mjs', import.meta.url),
          join(app, 'entry-closure.mjs'),
        );
        run(process.execPath, ['entry-closure.mjs'], app);
      });
    }

    await test.step('runs in the browser, with no request off this machine', async () => {
      const server = await serve(output);
      const context = await browser.newContext({
        serviceWorkers: 'block',
        locale: 'en-GB',
        timezoneId: 'America/New_York',
      });
      const offMachine = [];
      const errors = [];
      const loopback = (url) => new URL(url).hostname === '127.0.0.1';
      try {
        // Every request, redirect hops included, and every WebSocket: only loopback is allowed.
        context.on('request', (request) => {
          if (!loopback(request.url())) offMachine.push(request.url());
        });
        await context.route('**/*', (route) =>
          loopback(route.request().url()) ? route.continue() : route.abort(),
        );
        await context.routeWebSocket(/.*/, (socket) => {
          if (!loopback(socket.url())) {
            offMachine.push(socket.url());
            return socket.close();
          }
          return socket.connectToServer();
        });
        const page = await context.newPage();
        if (example === 'sveltekit') {
          await page.addInitScript(() => {
            const observer = new MutationObserver(() => {
              const count = document.querySelector(
                '[data-testid="packed-locale-count"] .hielo-resource-count',
              );
              const title = document.querySelector(
                '[data-testid="packed-authored-title"] .hielo-truncated-text',
              );
              if (count && title) {
                window.packedLocaleServerNode = count;
                window.packedAuthoredServerNode = title;
                observer.disconnect();
              }
            });
            observer.observe(document, { childList: true, subtree: true });
          });
        }
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
          if (message.type() === 'error' || /hydrat/i.test(message.text())) {
            errors.push(message.text());
          }
        });
        await page.goto(server.url);
        await expect(page.getByTestId('hierarchy')).toHaveText('Hierarchy valid');
        await expect(page.getByRole('table', { name: 'Files' }).getByRole('row')).toHaveCount(4);
        await expect(page.getByRole('treegrid', { name: 'Folder table' })).toBeVisible();
        const tree = page.getByRole('tree', { name: 'Folder tree' });
        await expect(tree.getByRole('treeitem', { name: 'guide.md' })).toHaveCount(0);
        await tree.getByRole('treeitem', { name: 'docs' }).click();
        await page.keyboard.press('ArrowRight');
        await expect(tree.getByRole('treeitem', { name: 'guide.md' })).toBeVisible();
        // The theme stylesheet arrived through the application's own CSS processing (a value its
        // minifier cannot shorten).
        expect(
          await page.evaluate(() =>
            getComputedStyle(document.documentElement)
              .getPropertyValue('--hielo-color-background')
              .trim(),
          ),
        ).toBe('#f4f7fa');
        if (example === 'sveltekit') {
          const unhydrated = await browser.newContext({
            javaScriptEnabled: false,
            serviceWorkers: 'block',
          });
          try {
            await unhydrated.route('**/*', (route) =>
              loopback(route.request().url()) ? route.continue() : route.abort(),
            );
            const before = await unhydrated.newPage();
            await before.goto(server.url);
            const host = before.getByRole('region', { name: 'نمونهٔ زبان فارسی' });
            const formatter = new Intl.NumberFormat('fa-IR-u-nu-arabext');
            await expect(host).toHaveAttribute('lang', 'fa-IR');
            await expect(host).toHaveCSS('direction', 'rtl');
            await expect(host.getByTestId('packed-locale-direction')).toHaveCSS('direction', 'ltr');
            await expect(host.getByRole('textbox', { name: 'نام پرونده' })).toHaveAttribute(
              'placeholder',
              'گزارش',
            );
            await expect(
              host.getByTestId('packed-locale-loading'),
              'packed locale uses the host message without scripts',
            ).toHaveText('در حال بارگیری');
            const date = new Intl.DateTimeFormat('fa-IR-u-nu-arabext', {
              dateStyle: 'medium',
              timeStyle: 'short',
              timeZone: 'UTC',
            });
            const dateText = date.format(new Date('2026-11-27T00:05:00.000Z'));
            await expect(
              host.locator('time'),
              'packed locale prerenders the date in UTC',
            ).toHaveText(dateText);
            await expect(
              host.getByTestId('packed-locale-empty').locator('.hielo-status__text'),
              'the explicit empty message stays empty in the initial response',
            ).toHaveText('');
            await expect(host.getByTestId('packed-locale-direction')).toContainText(
              formatter.format(0) + ' resources',
            );
            await expect(host.getByTestId('packed-locale-count')).toHaveText(
              formatter.format(1234) + ' resources',
            );
            const fallback = new Intl.NumberFormat('de-DE');
            await expect(
              host.getByTestId('packed-locale-format-fallback'),
              'packed locale uses the host-selected formatting fallback',
            ).toHaveText(fallback.format(1234) + ' resources');
            await expect(host.getByTestId('packed-locale-inherited')).toHaveText('در حال بارگیری');

            const hydrated = page.getByRole('region', { name: 'نمونهٔ زبان فارسی' });
            await expect(
              hydrated.getByTestId('packed-locale-empty').locator('.hielo-status__text'),
              'the explicit empty message stays empty after hydration',
            ).toHaveText('');
            await expect(
              hydrated.locator('time'),
              'packed locale keeps the UTC date after hydration',
            ).toHaveText(dateText);
            await hydrated.getByRole('button', { name: 'افزودن پرونده' }).click();
            const count = hydrated.getByTestId('packed-locale-count');
            await expect(count).toHaveText(formatter.format(1235) + ' resources');
            expect(
              await count
                .locator('.hielo-resource-count')
                .evaluate((element) => element === window.packedLocaleServerNode),
            ).toBe(true);

            const authored = before.getByRole('region', { name: 'Public Agua values' });
            await expect(
              authored.getByTestId('packed-authored-title').locator('.hielo-truncated-text'),
              'caller-owned Agua title renders as escaped text before scripts',
            ).toHaveText('Revenue <forecast> by region');
            await expect(authored.locator('forecast')).toHaveCount(0);
            const lightPaint = await authored
              .getByTestId('packed-swatch-light')
              .evaluate((element) => getComputedStyle(element).backgroundColor);
            await expect(
              authored.getByRole('button', { name: 'Choose ink' }).locator('.hielo-menu__swatch'),
              'the prerendered Agua swatch respects the independent light override',
            ).toHaveCSS('background-color', lightPaint);

            const hebrew = page.getByRole('region', { name: 'Hebrew message pack' });
            const opener = hebrew.getByRole('button', { name: 'הצגת חלון' });
            await opener.click();
            const dialog = hebrew.getByRole('dialog', { name: 'דוגמה לחלון' });
            await expect(dialog).toBeVisible();
            await dialog.getByRole('button', { name: 'סגירה', exact: true }).click();
            await expect(dialog).not.toBeVisible();
            await expect(opener).toBeFocused();

            const live = page.getByRole('region', { name: 'Public Agua values' });
            const title = live
              .getByTestId('packed-authored-title')
              .locator('.hielo-truncated-text');
            const help = live.getByRole('button', { name: 'Forecast help' });
            const relationship = await help.getAttribute('aria-describedby');
            expect(relationship).toBeTruthy();
            await expect(help).toHaveAccessibleDescription('Open the forecast');
            await live.getByRole('button', { name: 'Switch host locale' }).click();
            await expect(live).toHaveAttribute('lang', 'ar-SA');
            await expect(live).toHaveCSS('direction', 'rtl');
            await expect(title, 'the mounted title follows the host locale').toHaveText(
              'توقعات الإيرادات حسب المنطقة',
            );
            expect(
              await title.evaluate((element) => element === window.packedAuthoredServerNode),
            ).toBe(true);
            const nativeCount = new Intl.NumberFormat('ar-SA').format(1235);
            await expect(live.getByTestId('packed-authored-count')).toHaveText(
              `الموارد: ${nativeCount}`,
            );
            await expect(help).toHaveAccessibleDescription('افتح التوقعات');
            await expect(help).toHaveAttribute('aria-describedby', relationship);
            const nested = live.getByTestId('packed-authored-nested');
            await expect(nested).toHaveCSS('direction', 'ltr');
            await expect(nested.locator('.hielo-truncated-text')).toHaveText(
              'Revenue <forecast> by region',
            );
            await expect(nested.locator('.hielo-resource-count')).toHaveText('1,235 resources');

            const menu = live.getByRole('button', { name: 'Choose ink' });
            const darkPaint = await live
              .getByTestId('packed-swatch-dark')
              .evaluate((element) => getComputedStyle(element).backgroundColor);
            await live.getByRole('button', { name: 'Switch ink scheme' }).click();
            await expect(menu.locator('.hielo-menu__swatch')).toHaveCSS(
              'background-color',
              darkPaint,
            );
            await menu.click();
            await expect(
              live.getByRole('menuitem', { name: 'Adaptive ink' }).locator('.hielo-menu__swatch'),
            ).toHaveCSS('background-color', darkPaint);
            await expect(
              live.getByRole('menuitem', { name: 'Fixed ink' }).locator('.hielo-menu__swatch'),
            ).toHaveCSS('background-color', lightPaint);
          } finally {
            await unhydrated.close();
          }
        } else {
          const copied = page.getByRole('region', { name: 'Copied examples' });
          await expect(
            copied.getByRole('button', { name: 'Refresh', exact: true }),
          ).toHaveAccessibleDescription('Refresh the resource list');
          await expect(
            copied.getByTestId('truncated-report').locator('.hielo-truncated-text'),
          ).toHaveText('Temperature readings along the northern ridge');
        }
        expect(errors).toEqual([]);
        expect(offMachine).toEqual([]);
        // The boundary itself: a request off this machine is seen and refused.
        const probe = 'http://192.0.2.1/release-witness-probe';
        await page.evaluate((url) => fetch(url).catch(() => undefined), probe);
        expect(offMachine).toEqual([probe]);
      } finally {
        await context.close();
        await server.stop();
      }
    });
  });
}

test("the manual's generated chapters match the tarballs and the changesets", () => {
  test.setTimeout(0);
  const roots = Object.values(tarballs)
    .sort()
    .map((file) => {
      const into = join(scratch, 'extract', file);
      mkdirSync(into, { recursive: true });
      run('tar', ['-xzf', join(release, file), '-C', into], into);
      return join(into, 'package');
    });
  const svelte = roots.find(
    (root) =>
      JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).name === '@wolfmcnally/hielo',
  );
  const theme = readFileSync(join(PROJECT, 'packages/svelte/src/lib/theme.css'));
  expect(
    readFileSync(join(svelte, 'dist/theme.css')).equals(theme),
    'packed theme matches the checked stylesheet',
  ).toBe(true);

  for (const root of roots) {
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const aguaDependencies = Object.fromEntries(
      Object.entries(manifest.dependencies ?? {}).filter(([name]) => AGUA_NAMES.includes(name)),
    );
    expect(aguaDependencies, `${manifest.name} has the exact Agua dependency edges`).toEqual(
      root === svelte
        ? { '@wolfmcnally/color': AGUA_VERSION, '@wolfmcnally/istring': AGUA_VERSION }
        : {},
    );
    for (const field of ['devDependencies', 'peerDependencies', 'optionalDependencies']) {
      expect(
        Object.keys(manifest[field] ?? {}).filter((name) => AGUA_NAMES.includes(name)),
      ).toEqual([]);
    }
  }

  const colorReferences =
    /^dist\/primitives\/(menu\.d\.ts|MenuCore\.(svelte(\.d\.ts)?|d\.svelte\.ts))$/;
  const istringReferences =
    /^dist\/(locale\/authored-text\.(js|d\.ts)|primitives\/(Tooltip|TruncatedText)\.(svelte(\.d\.ts)?|d\.svelte\.ts))$/;
  // A package holds no archive or source map, and imports Agua only where its public types and
  // authored text need it.
  const unexpectedMembers = roots.flatMap((root) =>
    files(root).flatMap((path) => {
      const member = path.slice(root.length + 1);
      const content = /\.(js|json|svelte|ts|css|md)$/.test(member)
        ? readFileSync(path, 'utf8')
        : '';
      const stray = /\.(tgz|map)$/.test(member);
      const references =
        root === svelte && /^(package\.json|README\.md)$/.test(member) ? '' : content;
      const unapproved = [
        ...references.matchAll(/@wolfmcnally\/(?:color|istring|numeric)\b/g),
      ].some(([reference]) => {
        if (root !== svelte) return true;
        if (
          member.endsWith('.svelte') &&
          content
            .split('\n')
            .some((line) => line.includes(reference) && !/^\s*import type\b/.test(line))
        )
          return true;
        if (reference === '@wolfmcnally/color') {
          return !colorReferences.test(member);
        }
        return reference !== '@wolfmcnally/istring' || !istringReferences.test(member);
      });
      return stray || unapproved ? [member] : [];
    }),
  );
  expect(unexpectedMembers, 'unexpected Agua member or import in a Hielo package').toEqual([]);

  expect(apiReport(roots), 'run ./bin/pnpm run release:docs').toBe(
    readFileSync(API_REPORT, 'utf8'),
  );
  expect(releaseNotes(VERSION), 'run ./bin/pnpm run release:docs').toBe(
    readFileSync(RELEASE_NOTES, 'utf8'),
  );
});
