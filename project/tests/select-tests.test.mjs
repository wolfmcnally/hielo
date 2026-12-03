// The test selector against the real checkout: each case names the failure it would catch. No
// browser starts; discovery runs the runners' list modes once for the whole file.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { beforeAll, describe, expect, it } from 'vitest';

import {
  discover,
  frame,
  linkedPath,
  loadMap,
  model,
  ROOT,
  select,
  throughModuleOf,
} from '../scripts/select-tests.mjs';

const E2E = 'apps/playground/e2e/';
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
const head = (path) => git('show', `HEAD:./${path}`);
const blob = (path) => git('rev-parse', `HEAD:./${path}`).trim();

let context;
beforeAll(() => {
  context = { found: discover(), m: model() };
}, 60_000);

/** Select for one modified path whose new text is `edit` applied to its committed text. */
function modified(path, edit = (text) => text, options = {}) {
  return select([{ path: `project/${path}`, status: 'M', before: blob(path) }], {
    ...context,
    after: { [path]: edit(head(path)) },
    ...options,
  });
}

const e2e = (result) => result.members.filter((m) => m.startsWith('e2e ')).map((m) => m.slice(4));

describe('scoped selection', () => {
  it('the tree toolbar wrap edit runs the layout and tree specs and skips icons', async () => {
    const path = 'packages/svelte/src/lib/tree/TreeBody.svelte';
    expect(head(path)).toContain('.hielo-tree__toolbar {\n    flex-wrap: wrap;');
    const result = await modified(path, (text) =>
      text.replace(
        '.hielo-tree__toolbar {\n    flex-wrap: wrap;',
        '.hielo-tree__toolbar {\n    flex-wrap: nowrap;',
      ),
    );
    expect(result.mode, result.reason).toBe('SCOPED');
    expect(e2e(result)).toEqual(
      expect.arrayContaining([
        `${E2E}layout.spec.ts`,
        `${E2E}tree.spec.ts`,
        `${E2E}treegrid.spec.ts`,
      ]),
    );
    expect(e2e(result)).not.toContain(`${E2E}icons.spec.ts`);
  });

  it('a tree-only leaf skips the dates and table specs (an over-broad map)', async () => {
    const result = await modified('packages/svelte/src/lib/tree/ResourceTree.svelte');
    expect(result.mode, result.reason).toBe('SCOPED');
    expect(e2e(result)).toContain(`${E2E}tree.spec.ts`);
    expect(e2e(result)).not.toContain(`${E2E}dates.spec.ts`);
    expect(e2e(result)).not.toContain(`${E2E}table-grid.spec.ts`);
  });

  it('a shared component reaches the specs of its consumers (a missed consumer)', async () => {
    const result = await modified('packages/svelte/src/lib/primitives/Button.svelte');
    expect(result.mode, result.reason).toBe('SCOPED');
    expect(e2e(result)).toEqual(
      expect.arrayContaining([
        `${E2E}button-checkbox.spec.ts`,
        `${E2E}table-grid.spec.ts`,
        `${E2E}tree.spec.ts`,
      ]),
    );
  });

  it('a file browser page change reaches the spec that opens it through a helper', async () => {
    const result = await modified('apps/playground/src/files/FileBrowser.svelte');
    expect(result.mode, result.reason).toBe('SCOPED');
    expect(e2e(result)).toEqual(
      expect.arrayContaining([`${E2E}tree.spec.ts`, `${E2E}file-browser.spec.ts`]),
    );
  });

  it('a changed spec runs that spec alone, not the cross-cutting list', async () => {
    const result = await modified(`${E2E}icons.spec.ts`);
    expect(result.members).toEqual([`e2e ${E2E}icons.spec.ts`]);
  });

  it('Menu witness files join the component selection without suppressing handbook or shared inputs', async () => {
    const menu = 'packages/svelte/src/lib/primitives/MenuCore.svelte';
    const paths = [`${E2E}feedback.spec.ts`, `${E2E}compact-controls.spec.ts`, menu];
    const changes = paths.map((path) => ({
      path: `project/${path}`,
      status: 'M',
      before: blob(path),
    }));
    // Keep this case about an instance-local edit even when the live candidate changes a module.
    const local = '  function focusReturn() {';
    expect(head(menu)).toContain(local);
    const after = Object.fromEntries(paths.map((path) => [path, head(path)]));
    after[menu] = after[menu].replace(local, `  // Local focus change.\n${local}`);
    const candidate = { ...context, after };
    const result = await select(changes, candidate);
    expect(result.mode, result.reason).toBe('SCOPED');
    expect(result.members).toContain(
      'manual docs/browser/examples.spec.mjs\ta Menu preview changes a checkbox item in place and commits a radio item',
    );

    const shared = 'packages/svelte/src/lib/theme.css';
    const broad = await select(
      [...changes, { path: `project/${shared}`, status: 'M', before: blob(shared) }],
      candidate,
    );
    expect(broad.reason).toBe(`shared-style:${shared}`);
  });

  it('a chapter and a changeset run the proofs that read them (data that bypasses tests)', async () => {
    const chapter = await modified('docs/src/tree/rearranging.md');
    expect(chapter.members).toContain('vitest tests/docs-snippets.test.mjs');
    const changeset = git('ls-files', '.changeset')
      .split('\n')
      .find((p) => p.endsWith('.md'));
    const release = await modified(changeset);
    expect(release.members).toContain('vitest tests/release.test.mjs');
    expect(release.members).not.toContain(`e2e ${E2E}release.spec.mjs`);
  });
});

describe('full fallback', () => {
  const full = async (result, reason) => {
    expect(result.mode).toBe('FULL');
    expect(result.reason).toMatch(reason);
  };

  it('a change whose effects escape the component runs everything', async () => {
    await full(await modified('packages/svelte/src/lib/a11y/focus.ts'), /^non-component-module:/);
    await full(
      await modified('packages/svelte/src/lib/cards/Cards.svelte', (text) =>
        text.replace(
          '<script lang="ts" module>\n',
          '<script lang="ts" module>\n  const probe = 1;\n',
        ),
      ),
      /^module-script:/,
    );
    await full(
      await modified('packages/svelte/src/lib/tree/TreeBody.svelte', (text) =>
        text.replace('outline-offset: -1px;', 'outline-offset: -2px;'),
      ),
      /^global-style:/,
    );
    const m = {
      ...context.m,
      throughModule: new Set(['packages/svelte/src/lib/tree/ResourceTree.svelte']),
    };
    await full(
      await modified('packages/svelte/src/lib/tree/ResourceTree.svelte', undefined, { m }),
      /^reached-through-module:/,
    );
  });

  it('infrastructure, unknown and deleted paths run everything with the reason', async () => {
    await full(await modified('.node-version'), /^toolchain:/);
    await full(await modified('packages/svelte/src/lib/theme.css'), /^shared-style:/);
    await full(await modified('docs/theme/component-graph.css'), /^shared-style:/);
    const options = { ...context };
    await full(
      await select([{ path: 'project/new.txt', status: 'A', before: null }], options),
      /^unmapped:/,
    );
    const gone = { path: 'project/apps/playground/e2e/icons.spec.ts', status: 'D', before: null };
    await full(await select([gone], options), /^deleted:/);
    await full(
      await select(
        [
          {
            path: 'project/packages/svelte/src/lib/tree/TreeBody.svelte',
            status: 'M',
            before: null,
          },
        ],
        options,
      ),
      /^before-unknown:/,
    );
  });

  it('an incomplete map widens instead of skipping (a missing or partial declaration)', async () => {
    const partial = loadMap();
    delete partial.e2e[`${E2E}tree.spec.ts`].helpers;
    await full(
      await modified('packages/svelte/src/lib/tree/ResourceTree.svelte', undefined, {
        map: partial,
      }),
      /^guard:/,
    );
    const missing = loadMap();
    delete missing.e2e[`${E2E}dates.spec.ts`];
    await full(
      await modified('packages/svelte/src/lib/tree/ResourceTree.svelte', undefined, {
        map: missing,
      }),
      /^guard:/,
    );
  });
});

it('the answer is framed so a truncated one is detectable', async () => {
  const result = await modified(`${E2E}icons.spec.ts`);
  const lines = frame(result).split('\n');
  expect(lines.slice(0, 2)).toEqual(['SELECT v1', 'SCOPED 1']);
  const digest = createHash('sha256').update(result.members.join('\n')).digest('hex');
  expect(lines.at(-1)).toBe(`END 1 ${digest}`);
});

const APP = 'apps/playground/src/App.svelte';
const TREE_BODY = 'packages/svelte/src/lib/tree/TreeBody.svelte';
const CUSTOM = 'apps/playground/src/table/CustomObjects.svelte';

describe('inputs and routes', () => {
  it('a release chapter runs the release witness only under the release browser profile', async () => {
    const devResult = await modified('docs/src/architecture/release_notes.md');
    expect(devResult.members).not.toContain(`e2e ${E2E}release.spec.mjs`);
    const previous = process.env.HIELO_BROWSER_PROFILE;
    process.env.HIELO_BROWSER_PROFILE = 'release';
    try {
      const releaseFound = {
        ...context.found,
        e2e: [
          ...new Set([...context.found.e2e, `${E2E}release.spec.mjs`, `${E2E}touch.spec.ts`]),
        ].sort(),
        cases: context.found.cases.flatMap((c) =>
          ['chromium', 'firefox', 'webkit'].map((project) => ({ ...c, project })),
        ),
      };
      const releaseResult = await modified('docs/src/architecture/release_notes.md', undefined, {
        found: releaseFound,
      });
      expect(releaseResult.members).toContain(`e2e ${E2E}release.spec.mjs`);
    } finally {
      if (previous === undefined) delete process.env.HIELO_BROWSER_PROFILE;
      else process.env.HIELO_BROWSER_PROFILE = previous;
    }
  });

  it('every test.skip() site in browser specs is declared in test-map.json skips', () => {
    const map = loadMap();
    const skippedFiles = new Set(map.skips.map((entry) => entry.file));
    const discovered = new Map();
    for (const testCase of context.found.cases) {
      if (!discovered.has(testCase.file)) discovered.set(testCase.file, new Set());
      discovered.get(testCase.file).add(testCase.title);
    }
    for (const entry of map.skips) {
      expect(
        discovered.get(entry.file)?.has(entry.title),
        `Declared skip not discovered: ${entry.file} -> ${entry.title}`,
      ).toBe(true);
    }
    const specFiles = [...context.found.e2e, ...new Set(context.found.manual.map((t) => t.file))];
    for (const file of specFiles) {
      const source = context.m.read(file);
      if (/\btest\.skip\(/.test(source)) {
        expect(
          skippedFiles.has(file),
          `${file} calls test.skip() without a test-map.json skips entry`,
        ).toBe(true);
      }
    }
  });

  it('a component edge change runs the live component graph test (a missed scanner input)', async () => {
    const result = await modified('packages/svelte/src/lib/primitives/Button.svelte');
    expect(result.members).toContain('vitest tests/component-graph.test.mjs');
  });

  it('pages come from the app dispatch, so swapped routes swap the specs (a wrong page)', async () => {
    const direct = await modified(CUSTOM);
    expect(e2e(direct)).toContain(`${E2E}table-custom.spec.ts`);
    expect(e2e(direct)).not.toContain(`${E2E}table-controlled.spec.ts`);
    const app = head(APP);
    const swapped = app
      .replace('<ControlledObjects />', '<SWAP />')
      .replace('<CustomObjects />', '<ControlledObjects />')
      .replace('<SWAP />', '<CustomObjects />');
    expect(swapped).not.toBe(app);
    const result = await modified(CUSTOM, undefined, { m: undefined, texts: { [APP]: swapped } });
    expect(e2e(result)).toContain(`${E2E}table-controlled.spec.ts`);
    expect(e2e(result)).not.toContain(`${E2E}table-custom.spec.ts`);
  });

  it('a manual example declared for no component is refused', async () => {
    const map = loadMap();
    const title = Object.keys(map.manual.examples).find((t) =>
      Array.isArray(map.manual.examples[t]),
    );
    map.manual.examples[title] = [];
    const result = await modified(TREE_BODY, undefined, { map });
    expect(result.reason).toMatch(/^guard: examples\.spec/);
  });
});

describe('navigation the selector does not read', () => {
  const guarded = async (spec, edit) => {
    const text = edit(head(spec));
    expect(text).not.toBe(head(spec));
    const result = await modified(TREE_BODY, undefined, { m: undefined, texts: { [spec]: text } });
    expect(result.mode).toBe('FULL');
    expect(result.reason).toMatch(/^guard: /);
  };

  it('an extra element-access goto widens (a second navigation the declaration misses)', () =>
    guarded(
      `${E2E}table-controlled.spec.ts`,
      (text) =>
        `${text}\ntest('probe', async ({ page }) => {\n  await page['goto']('/#/files');\n});\n`,
    ));

  it('a helper imported under another name widens (an aliased navigation)', () =>
    guarded(`${E2E}tree.spec.ts`, (text) =>
      text
        .replace('openFileBrowser, pressTab', 'openFileBrowser as openFiles, pressTab')
        .replace(/openFileBrowser\(page/g, 'openFiles(page'),
    ));
});

describe('edges the selector must not drop', () => {
  it('a component imported in page markup reaches the spec of that page', async () => {
    const date = 'packages/svelte/src/lib/date/DatePicker.svelte';
    expect(e2e(await modified(date))).not.toContain(`${E2E}table-custom.spec.ts`);
    const page = `${head(CUSTOM)}\n{#await import('../../../../packages/svelte/src/lib/date/DatePicker.svelte') then picker}{/await}\n`;
    const result = await modified(date, undefined, { m: undefined, texts: { [CUSTOM]: page } });
    expect(e2e(result)).toContain(`${E2E}table-custom.spec.ts`);
  });

  it('a module importing a consumer of the change widens (an effect through a module)', async () => {
    const m = {
      ...context.m,
      throughModule: new Set(['packages/svelte/src/lib/tree/ResourceTree.svelte']),
    };
    const result = await modified(TREE_BODY, undefined, { m });
    expect(result.reason).toMatch(/^reached-through-module:.*ResourceTree/);
  });

  it('the components non-component modules import are found, barrels aside', () => {
    const graph = new Map([
      ['packages/svelte/src/lib/x/helper.ts', new Set(['packages/svelte/src/lib/x/B.svelte'])],
      ['packages/svelte/src/lib/x/C.svelte', new Set(['packages/svelte/src/lib/x/D.svelte'])],
      ['packages/svelte/src/lib/index.ts', new Set(['packages/svelte/src/lib/x/E.svelte'])],
    ]);
    expect([...throughModuleOf(graph)]).toEqual(['packages/svelte/src/lib/x/B.svelte']);
  });
});

describe('styles and scripts that escape a file', () => {
  const escapes = async (path, edit, reason) => {
    const text = edit(head(path));
    expect(text).not.toBe(head(path));
    const result = await modified(path, () => text);
    expect(result.mode).toBe('FULL');
    expect(result.reason).toMatch(reason);
  };

  it('an at-rule other than a conditional group widens, header or body (a font or keyframes that escapes)', async () => {
    await escapes(
      TREE_BODY,
      (t) =>
        t.replace(
          '  .hielo-tree__toolbar {',
          "  @font-face {\n    font-family: 'Probe';\n    src: local('Probe');\n  }\n\n  .hielo-tree__toolbar {",
        ),
      /^global-style:/,
    );
    await escapes(
      'packages/svelte/src/lib/primitives/Spinner.svelte',
      (t) => t.replace('transform: rotate(360deg);', 'transform: rotate(359deg);'),
      /^global-style:/,
    );
  });

  it('a style line that is not wholly inside one local rule widens', () =>
    escapes(
      TREE_BODY,
      (t) =>
        t.replace(
          '.hielo-tree__toolbar {\n    flex-wrap: wrap;',
          '.hielo-tree__toolbar {\n    flex-wrap: wrap; } .stray { color: red;',
        ),
      /^unclassified-style:/,
    ));

  it('a playground page module script or global rule widens (an eagerly loaded effect)', async () => {
    await escapes(
      CUSTOM,
      (t) =>
        t.replace(
          '<script lang="ts">',
          '<script lang="ts" module>\n  globalThis.probe = 1;\n</script>\n\n<script lang="ts">',
        ),
      /^module-script:/,
    );
    await escapes(
      CUSTOM,
      (t) => t.replace('<style>', '<style>\n  :global(body) {\n    color: red;\n  }'),
      /^global-style:/,
    );
  });
});

describe('paths and tests', () => {
  it('a symbolic link, or a link above a path, is found (an alias that splits identity)', () => {
    const root = mkdtempSync(join(tmpdir(), 'hielo-links-'));
    try {
      mkdirSync(join(root, 'a'));
      writeFileSync(join(root, 'a/f'), 'x');
      symlinkSync('a', join(root, 'l'));
      symlinkSync('f', join(root, 'a/g'));
      symlinkSync('missing', join(root, 'd'));
      expect(linkedPath(root, 'a/f')).toBe(null);
      expect(linkedPath(root, 'l/f')).toBe('l');
      expect(linkedPath(root, 'a/g')).toBe('a/g');
      expect(linkedPath(root, 'd')).toBe('d');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('a changed derived Vitest file runs itself alone, not the cross-cutting list', async () => {
    const result = await modified('packages/svelte/test/tree-ssr.test.ts');
    expect(result.members).toEqual(['vitest packages/svelte/test/tree-ssr.test.ts']);
  });

  it('the lint configuration runs everything', async () => {
    const result = await modified('eslint.config.js');
    expect(result.reason).toMatch(/^toolchain:/);
  });
});

describe('route changes and barrel uses the declaration does not show', () => {
  const DATE = 'packages/svelte/src/lib/date/DatePicker.svelte';
  const TABLE_CUSTOM = `${E2E}table-custom.spec.ts`;

  it('a link click after a helper widens (a route change the declaration misses)', async () => {
    const spec = head(TABLE_CUSTOM);
    const clicked = spec.replace(
      'await openCustomTable(page);',
      "await openCustomTable(page);\n    await page.getByRole('link', { name: 'Local objects' }).click();",
    );
    expect(clicked).not.toBe(spec);
    const result = await modified(TREE_BODY, undefined, {
      m: undefined,
      texts: { [TABLE_CUSTOM]: clicked },
    });
    expect(result.reason).toMatch(/^guard: .*table-custom\.spec\.ts/);
  });

  it('a page that changes the route makes its specs cross-cutting', async () => {
    expect(e2e(await modified(DATE))).not.toContain(TABLE_CUSTOM);
    const page = head(CUSTOM).replace(
      '<script lang="ts">',
      '<script lang="ts">\n  history.pushState(null, "", "#/table");',
    );
    const result = await modified(DATE, undefined, { m: undefined, texts: { [CUSTOM]: page } });
    expect(result.because.get(`e2e ${TABLE_CUSTOM}`)).toMatch(/changes the route/);
  });

  it('a dynamic use of the barrel beside a named import reaches every component (a mixed import)', async () => {
    const page = head(CUSTOM).replace(
      '<script lang="ts">',
      '<script lang="ts">\n  const later = import(\'@wolfmcnally/hielo\');',
    );
    expect(page).not.toBe(head(CUSTOM));
    const result = await modified(DATE, undefined, { m: undefined, texts: { [CUSTOM]: page } });
    expect(e2e(result)).toContain(TABLE_CUSTOM);
  });
});
