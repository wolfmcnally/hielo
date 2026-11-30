import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, expect, it } from 'vitest';

// The packaged library keeps the layout stylesheet: an application importing only a composite,
// or a page linking the stylesheet by its package path, still gets the rules.

const root = fileURLToPath(new URL('../', import.meta.url));
const out = mkdtempSync(join(tmpdir(), 'hielo-package-'));
afterAll(() => rmSync(out, { recursive: true, force: true }));

it('emits layout.css, keeps its import in the composites and exports it', () => {
  const bin = fileURLToPath(new URL('../../../node_modules/.bin/svelte-package', import.meta.url));
  execFileSync(bin, ['-i', 'src/lib', '-o', out], { cwd: root, stdio: 'pipe' });
  expect(existsSync(join(out, 'layout/layout.css'))).toBe(true);
  for (const composite of ['table/ResourceTable.svelte', 'tree/TreeBody.svelte']) {
    expect(readFileSync(join(out, composite), 'utf8'), composite).toContain(
      "import '../layout/layout.css';",
    );
  }
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    exports: Record<string, unknown>;
  };
  expect(manifest.exports['./layout.css']).toEqual({
    types: './dist/layout/layout.css.d.ts',
    default: './dist/layout/layout.css',
  });
}, 120_000);
