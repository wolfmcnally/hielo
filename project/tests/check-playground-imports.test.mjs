import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterAll, expect, it } from 'vitest';

import { refusals } from '../scripts/check-playground-imports.mjs';

const roots = [];
afterAll(() => roots.forEach((root) => rmSync(root, { recursive: true, force: true })));

function workspace(files) {
  const root = mkdtempSync(join(tmpdir(), 'hielo-playground-imports-'));
  roots.push(root);
  const all = {
    'packages/svelte/package.json': JSON.stringify({
      name: '@wolfmcnally/hielo',
      exports: { '.': './dist/index.js', './theme.css': './dist/theme.css' },
    }),
    ...files,
  };
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return refusals(root);
}

it('passes public entry points and local imports', () => {
  expect(
    workspace({
      'apps/playground/src/main.ts':
        "import { Button } from '@wolfmcnally/hielo';\nimport '@wolfmcnally/hielo/theme.css';\nimport './local.js';\n",
    }),
  ).toEqual([]);
});

it('refuses a deep path in component markup, a type-only deep path and paths into packages/ from code and CSS', () => {
  const found = workspace({
    'apps/playground/src/App.svelte':
      "<script lang=\"ts\">\n  import type { Row } from '@wolfmcnally/hielo/dist/table/rows.js';\n</script>\n\n<button onclick={() => import('@wolfmcnally/hielo/dist/menu.js')}>Load</button>\n",
    'apps/playground/src/util.ts': "export * from '../../../packages/svelte/src/lib/index.js';\n",
    'apps/playground/src/app.css': "@import '../../../packages/svelte/src/lib/theme.css';\n",
  });
  expect(found.join('\n')).toContain(
    'App.svelte:2: @wolfmcnally/hielo/dist/table/rows.js is not a public entry point',
  );
  expect(found.join('\n')).toContain(
    'App.svelte:5: @wolfmcnally/hielo/dist/menu.js is not a public entry point',
  );
  expect(found.join('\n')).toContain(
    'util.ts:1: ../../../packages/svelte/src/lib/index.js reaches into packages/svelte/src/lib/index.js',
  );
  expect(found.join('\n')).toContain(
    'app.css:1: ../../../packages/svelte/src/lib/theme.css reaches into packages/svelte/src/lib/theme.css',
  );
});
