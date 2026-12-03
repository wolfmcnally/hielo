// The import-graph check, run exactly as the lint gate runs it (the CLI), against small
// workspaces each case writes, and against this workspace itself.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const workspace = fileURLToPath(new URL('..', import.meta.url));
const script = join(workspace, 'scripts', 'check-module-graph.mjs');
const roots = [];

const TSCONFIG = {
  compilerOptions: {
    verbatimModuleSyntax: true,
    paths: {
      '@wolfmcnally/hielo-core': ['./packages/core/src/index.ts'],
      '@wolfmcnally/hielo': ['./packages/svelte/src/lib/index.ts'],
      '@wolfmcnally/hielo/state': ['./packages/svelte/src/lib/state/index.ts'],
      '@wolfmcnally/hielo/locale/*': ['./packages/svelte/src/lib/locale/packs/*.ts'],
    },
  },
};

// A clean workspace: core's model under its index, the Svelte package's state and table areas.
const CLEAN = {
  'packages/core/src/index.ts': "export { item } from './model/item.js';\n",
  'packages/core/src/model/item.ts': 'export const item = 1;\n',
  'packages/svelte/src/lib/index.ts': "export { default as Table } from './table/Table.svelte';\n",
  'packages/svelte/src/lib/state/index.ts':
    "import { item } from '@wolfmcnally/hielo-core';\nexport const state = item;\n",
  'packages/svelte/src/lib/table/Table.svelte':
    '<script lang="ts">\n  import { state } from \'../state/index.js\';\n</script>\n<p>{state}</p>\n',
};

function graph(files) {
  const root = mkdtempSync(join(tmpdir(), 'hielo-graph-'));
  roots.push(root);
  writeFileSync(join(root, 'tsconfig.base.json'), JSON.stringify(TSCONFIG));
  for (const [path, text] of Object.entries({ ...CLEAN, ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  const result = spawnSync(process.execPath, [script, '--root', root], { encoding: 'utf8' });
  return { status: result.status, output: result.stdout + result.stderr };
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

const CORE_A = 'packages/core/src/model/a.ts';
const CORE_B = 'packages/core/src/model/b.ts';

const CYCLE_BACK = "import { a } from './a.js';\nexport const b = a;\nexport type B = number;\n";
const SVELTE_LIB = 'packages/svelte/src/lib';

describe('the import-graph check', () => {
  it('passes a clean workspace and prints its directories from the bottom up', () => {
    const { status, output } = graph({});
    expect(output).toContain('MODULE GRAPH PASS 5 modules, 4 value imports');
    expect(output.indexOf('  packages/core/src/model')).toBeLessThan(
      output.indexOf('  packages/svelte/src/lib/table ->'),
    );
    expect(output).toContain('directory cycles: none');
    expect(status).toBe(0);
  });

  it.each([
    ['an import', "import { b } from './b.js';\nexport const a = b;\n"],
    ['a re-export', "export { b } from './b.js';\n"],
    ['a bare import', "import './b.js';\nexport const a = 1;\n"],
    ['a script import()', "export const a = () => import('./b.js');\n"],
    ['a template-literal import()', 'export const a = () => import(`./b.js`);\n'],
    [
      'an inline type import, which TypeScript keeps',
      "import { type B } from './b.js';\nexport let a: B;\n",
    ],
    ['an inline type re-export, which TypeScript keeps', "export { type B } from './b.js';\n"],
  ])('refuses a module cycle closed by %s', (_, code) => {
    const { status, output } = graph({ [CORE_A]: code, [CORE_B]: CYCLE_BACK });
    expect(output).toContain(`module cycle: ${CORE_A} <-> ${CORE_B}`);
    expect(status).toBe(1);
  });

  it('resolves a wildcard workspace subpath to its file and refuses missing packs', () => {
    const consumer = `${SVELTE_LIB}/state/use.ts`;
    const pack = `${SVELTE_LIB}/locale/packs/he-IL.ts`;
    const importing =
      "import messages from '@wolfmcnally/hielo/locale/he-IL';\nexport { messages };\n";
    const resolved = graph({ [consumer]: importing, [pack]: 'export default {};\n' });
    expect(resolved.status).toBe(0);
    expect(resolved.output).toContain('locale/packs');
    const missing = graph({ [consumer]: importing });
    expect(missing.status).toBe(1);
    expect(missing.output).toContain('@wolfmcnally/hielo/locale/he-IL');
  });

  it('refuses a module that imports itself', () => {
    const { status, output } = graph({ [CORE_A]: "import './a.js';\nexport const a = 1;\n" });
    expect(output).toContain(`module cycle: ${CORE_A}`);
    expect(status).toBe(1);
  });

  it.each([
    [
      'a component script',
      '<script lang="ts" module>\n  import { c } from \'./columns.js\';\n</script>\n<p>{c}</p>\n',
    ],
    ['component markup', "<button onclick={() => import('./columns.js')}>Load</button>\n"],
  ])('refuses a cycle through %s', (_, component) => {
    const { status, output } = graph({
      [`${SVELTE_LIB}/table/columns.ts`]: "import T from './Table.svelte';\nexport const c = T;\n",
      [`${SVELTE_LIB}/table/Table.svelte`]: component,
    });
    expect(output).toContain(
      `module cycle: ${SVELTE_LIB}/table/Table.svelte <-> ${SVELTE_LIB}/table/columns.ts`,
    );
    expect(status).toBe(1);
  });

  it.each([
    ['a .svelte.js specifier to its .svelte.ts source', './m.svelte.js', 'm.svelte.ts'],
    ['an extensionless specifier to its .ts module', './m', 'm.ts'],
    ['a directory to its index', './m', 'm/index.ts'],
  ])('resolves %s', (_, specifier, target) => {
    const { status, output } = graph({
      [`${SVELTE_LIB}/state/use.ts`]: `import { m } from '${specifier}';\nexport const u = m;\n`,
      [`${SVELTE_LIB}/state/${target}`]:
        "import { u } from '" +
        (target.includes('/') ? '../use.js' : './use.js') +
        "';\nexport const m = u;\n",
    });
    expect(output).toMatch(new RegExp(`module cycle: .*${target.replace('.', '\\.')}`));
    expect(status).toBe(1);
  });

  it('resolves the state alias', () => {
    const { status, output } = graph({
      [`${SVELTE_LIB}/state/index.ts`]:
        "import { t } from '../table/t.js';\nexport const state = t;\n",
      [`${SVELTE_LIB}/table/t.ts`]:
        "import { state } from '@wolfmcnally/hielo/state';\nexport const t = state;\n",
    });
    expect(output).toContain(
      `module cycle: ${SVELTE_LIB}/state/index.ts <-> ${SVELTE_LIB}/table/t.ts`,
    );
    expect(status).toBe(1);
  });

  it.each([
    ['import type', "import type { B } from './b.js';\nexport let a: B;\n"],
    ['export type', "export type { B } from './b.js';\n"],
  ])('leaves out %s, which TypeScript erases', (_, code) => {
    const { status } = graph({ [CORE_A]: code, [CORE_B]: CYCLE_BACK });
    expect(status).toBe(0);
  });

  it("leaves out a component script's all-type import, which Svelte erases", () => {
    const { status } = graph({
      [`${SVELTE_LIB}/table/columns.ts`]:
        "import T from './Table.svelte';\nexport const c = T;\nexport type C = number;\n",
      [`${SVELTE_LIB}/table/Table.svelte`]:
        '<script lang="ts">\n  import { type C } from \'./columns.js\';\n  let c: C = 1;\n</script>\n<p>{c}</p>\n',
    });
    expect(status).toBe(0);
  });

  it.each([
    ['a TypeScript component', 'lang="ts" ', 0],
    ['a JavaScript component', '', 1],
  ])("follows Svelte's rule for an empty re-export in %s", (_, lang, expected) => {
    const { status } = graph({
      [`${SVELTE_LIB}/table/columns.ts`]: "import T from './Table.svelte';\nexport const c = T;\n",
      [`${SVELTE_LIB}/table/Table.svelte`]: `<script ${lang}module>\n  export {} from './columns.js';\n</script>\n<p>table</p>\n`,
    });
    expect(status).toBe(expected);
  });

  it('counts an empty import in a TypeScript component, which still evaluates', () => {
    const { status, output } = graph({
      [`${SVELTE_LIB}/table/columns.ts`]: "import T from './Table.svelte';\nexport const c = T;\n",
      [`${SVELTE_LIB}/table/Table.svelte`]:
        '<script lang="ts" module>\n  import {} from \'./columns.js\';\n</script>\n<p>table</p>\n',
    });
    expect(output).toContain('module cycle');
    expect(status).toBe(1);
  });

  it('accepts an existing stylesheet, relative or through a workspace subpath', () => {
    const { status } = graph({
      [`${SVELTE_LIB}/theme.css`]: ':root {}\n',
      [`${SVELTE_LIB}/state/index.ts`]:
        "import '../theme.css';\nimport '@wolfmcnally/hielo/theme.css';\nimport { item } from '@wolfmcnally/hielo-core';\nexport const state = item;\n",
    });
    expect(status).toBe(0);
  });

  it.each([
    [
      'a missing relative stylesheet',
      `${SVELTE_LIB}/state/index.ts`,
      "import './missing.css';\nexport const state = 1;\n",
      "'./missing.css' names no production source",
    ],
    [
      'a missing workspace stylesheet',
      `${SVELTE_LIB}/state/index.ts`,
      "import '@wolfmcnally/hielo/missing.css';\nexport const state = 1;\n",
      "'@wolfmcnally/hielo/missing.css' names no production source",
    ],
    [
      'a core import of a Svelte-package stylesheet',
      'packages/core/src/model/item.ts',
      "import '../../../svelte/src/lib/theme.css';\nexport const item = 1;\n",
      '@wolfmcnally/hielo-core imports the Svelte package',
    ],
  ])('refuses %s', (_, path, code, diagnostic) => {
    const { status, output } = graph({ [`${SVELTE_LIB}/theme.css`]: ':root {}\n', [path]: code });
    expect(output).toContain(diagnostic);
    expect(status).toBe(1);
  });

  it('refuses a source that does not parse as a tool error, naming the file and line', () => {
    const { status, output } = graph({
      [CORE_A]: "export const a = 1;\nimport { from './b.js';\n",
    });
    expect(output).toContain(`MODULE GRAPH ERROR ${CORE_A}:2:`);
    expect(status).toBe(2);
  });

  it.each([
    ['an incomplete --root', ['--root']],
    ['a missing workspace', ['--root', join(tmpdir(), 'hielo-graph-absent')]],
  ])('reports %s as a tool error', (_, args) => {
    const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    expect(result.stderr).toMatch(/^MODULE GRAPH ERROR /);
    expect(result.status).toBe(2);
  });

  it('leaves out tests', () => {
    const { status } = graph({
      'packages/core/src/model/item.test.ts':
        "import { item } from '../index.js';\nexport { item };\n",
      'packages/core/src/model/item.ts': 'export const item = 1;\n',
    });
    expect(status).toBe(0);
  });

  it('refuses core importing the Svelte package', () => {
    const { status, output } = graph({
      'packages/core/src/model/item.ts':
        "import { state } from '../../../svelte/src/lib/state/index.js';\nexport const item = state;\n",
    });
    expect(output).toContain('@wolfmcnally/hielo-core imports the Svelte package');
    expect(status).toBe(1);
  });

  it.each([
    [
      'an unknown workspace alias',
      "import { x } from '@wolfmcnally/hielo-missing';\nexport const a = x;\n",
      "'@wolfmcnally/hielo-missing' names no production source",
    ],
    [
      'a missing relative module',
      "import { x } from './missing.js';\nexport const a = x;\n",
      "'./missing.js' names no production source",
    ],
    [
      'a computed import()',
      "const name = './b.js';\nexport const a = () => import(name);\n",
      'import() of a computed specifier',
    ],
  ])('refuses %s', (_, code, diagnostic) => {
    const { status, output } = graph({ [CORE_A]: code, [CORE_B]: 'export const b = 1;\n' });
    expect(output).toContain(`${CORE_A}:`);
    expect(output).toContain(diagnostic);
    expect(status).toBe(1);
  });

  it('refuses a cycle between directories that no module cycle closes', () => {
    const { status, output } = graph({
      [`${SVELTE_LIB}/state/use.ts`]: "import { t } from '../table/t.js';\nexport const u = t;\n",
      [`${SVELTE_LIB}/table/t.ts`]: 'export const t = 1;\n',
      [`${SVELTE_LIB}/table/v.ts`]:
        "import { state } from '../state/index.js';\nexport const v = state;\n",
    });
    expect(output).not.toContain('module cycle');
    expect(output).toContain(`${SVELTE_LIB}/state <-> ${SVELTE_LIB}/table`);
    expect(status).toBe(1);
  });

  it('refuses a directory cycle closed through an intra-package stylesheet import', () => {
    const { status, output } = graph({
      [`${SVELTE_LIB}/state/style.css`]: '.a {}\n',
      [`${SVELTE_LIB}/state/use.ts`]: "import { t } from '../table/t.js';\nexport const u = t;\n",
      [`${SVELTE_LIB}/table/t.ts`]: "import '../state/style.css';\nexport const t = 1;\n",
    });
    expect(output).toContain(`${SVELTE_LIB}/state <-> ${SVELTE_LIB}/table`);
    expect(status).toBe(1);
  });

  it('resolves a workspace stylesheet subpath via package.json exports', () => {
    const { status } = graph({
      'packages/svelte/package.json': JSON.stringify({
        name: '@wolfmcnally/hielo',
        exports: { './layout.css': { default: './dist/layout/layout.css' } },
      }),
      [`${SVELTE_LIB}/layout/layout.css`]: '.hielo-box {}\n',
      [`${SVELTE_LIB}/table/Table.svelte`]:
        "<script lang=\"ts\">\n  import '@wolfmcnally/hielo/layout.css';\n  import { state } from '../state/index.js';\n</script>\n<p>{state}</p>\n",
    });
    expect(status).toBe(0);
  });

  it('passes this workspace', () => {
    const result = spawnSync(process.execPath, [script], { encoding: 'utf8' });
    expect(result.stdout).toMatch(/^MODULE GRAPH PASS/);
    expect(result.status).toBe(0);
  });
});
