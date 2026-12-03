import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { apiReport } from '../scripts/api-report.mjs';
import { assembleLayoutCss } from '../scripts/layout-css.mjs';
import {
  build,
  checkPackage,
  DEFAULT_VERSION as VERSION,
  PROJECT,
  stage,
} from '../scripts/release.mjs';

// The release script's refusing checks, without a browser. The release witness in the browser
// lane (apps/playground/e2e/release.spec.ts) packs, installs and runs the real tarballs.

const scratch = mkdtempSync(join(tmpdir(), 'hielo-release-test-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

describe('the tarball checks', () => {
  let count = 0;
  // A small, valid package; `plant` changes one thing in a fresh copy of it.
  function pkg(plant = () => {}) {
    const root = join(scratch, `pkg-${(count += 1)}`);
    mkdirSync(join(root, 'dist/inner'), { recursive: true });
    const manifest = {
      name: '@hielo/probe',
      version: VERSION,
      exports: { '.': { types: './dist/index.d.ts', default: './dist/index.js' } },
    };
    writeFileSync(join(root, 'dist/index.js'), "export { a } from './inner/a.js';\n");
    writeFileSync(join(root, 'dist/index.d.ts'), "export { a } from './inner/a.js';\n");
    writeFileSync(join(root, 'dist/inner/a.js'), 'export const a = 1;\n');
    writeFileSync(join(root, 'dist/inner/a.d.ts'), 'export declare const a = 1;\n');
    writeFileSync(join(root, 'README.md'), '# probe\n');
    cpSync(join(PROJECT, 'LICENSE'), join(root, 'LICENSE'));
    cpSync(join(PROJECT, 'NOTICE'), join(root, 'NOTICE'));
    plant(root, manifest);
    writeFileSync(join(root, 'package.json'), JSON.stringify(manifest));
    return checkPackage(root, { version: VERSION });
  }

  it('pass a package of only allowed members whose entry points and imports resolve', () => {
    expect(pkg()).toEqual([]);
  });

  it.each([
    [
      'a member outside the allowlist',
      (root) => writeFileSync(join(root, 'index.ts'), ''),
      'index.ts is not an allowed member',
    ],
    [
      'a source map',
      (root) => writeFileSync(join(root, 'dist/index.js.map'), '{}'),
      'dist/index.js.map is a source map',
    ],
    [
      'a source-map link',
      (root) =>
        writeFileSync(
          join(root, 'dist/inner/a.js'),
          'export const a = 1;\n//# sourceMappingURL=a.js.map\n',
        ),
      'dist/inner/a.js links a source map',
    ],
    [
      'test code',
      (root) => writeFileSync(join(root, 'dist/inner/a.test.js'), ''),
      'dist/inner/a.test.js is test or playground code',
    ],
    [
      'an import that leaves the package',
      (root) =>
        writeFileSync(join(root, 'dist/inner/a.js'), "export { b } from '../../../outside.js';\n"),
      'dist/inner/a.js imports ../../../outside.js',
    ],
    [
      'an entry point that is not packed',
      (_root, manifest) => (manifest.exports['./extra.css'] = './dist/extra.css'),
      './dist/extra.css (an entry point) is not a file in the package',
    ],
    [
      'a NOTICE that differs from the project',
      (root) => writeFileSync(join(root, 'NOTICE'), 'other\n'),
      'NOTICE is missing or differs',
    ],
    [
      'an internal dependency on another version',
      (_root, manifest) => (manifest.dependencies = { '@wolfmcnally/hielo-core': 'workspace:*' }),
      'depends on @wolfmcnally/hielo-core workspace:*',
    ],
    [
      'a relative import hidden behind a comment',
      (root) =>
        writeFileSync(
          join(root, 'dist/inner/a.js'),
          "export { b } from /* moved */ './gone.js';\n",
        ),
      'dist/inner/a.js imports ./gone.js',
    ],
    [
      'a source-map link in a stylesheet',
      (root) =>
        writeFileSync(
          join(root, 'dist/theme.css'),
          ':root {}\n/*# sourceMappingURL=theme.css.map */\n',
        ),
      'dist/theme.css links a source map',
    ],
    [
      'an entry point that is a directory',
      (_root, manifest) =>
        (manifest.exports['./inner'] = { types: './dist/inner/a.d.ts', default: './dist/inner' }),
      './dist/inner (an entry point) is not a file in the package',
    ],
    [
      'an export with no types condition',
      (_root, manifest) => (manifest.exports['./a'] = { default: './dist/inner/a.js' }),
      'export ./a has no types condition',
    ],
    [
      'a Svelte package that does not depend on Core',
      (_root, manifest) => (manifest.name = '@wolfmcnally/hielo'),
      `hielo: depends on @wolfmcnally/hielo-core undefined, expected exactly ${VERSION}`,
    ],
  ])('refuse %s', (_, plant, expected) => {
    expect(pkg(plant).join('\n')).toContain(expected);
  });
});

it.each(['01.0.0', '1.0.0-', '1.0'])('refuses the malformed version %s', (version) => {
  expect(() => build(version)).toThrow(`not a semantic version: ${version}`);
});

describe('the public API report', () => {
  let roots;
  let baseline;
  // The staged packages, as `release.mjs` packs them, laid out as extracted tarballs.
  beforeAll(() => {
    stage(VERSION, join(scratch, 'stage'));
    roots = ['core', 'svelte'].map((name) => join(scratch, 'stage', name));
    baseline = apiReport(roots);
  }, 0);

  function changed(file, from, to) {
    const path = join(scratch, 'stage', 'svelte', 'dist', file);
    const original = readFileSync(path, 'utf8');
    expect(original.split(from).length, `${file} holds ${from} once`).toBe(2);
    writeFileSync(path, original.replace(from, to));
    try {
      return apiReport(roots);
    } finally {
      writeFileSync(path, original);
    }
  }

  it("records a same-name, same-kind change of a component method's parameter type", () => {
    // The declaration Node16 reads for `./Menu.svelte`.
    const report = changed(
      'primitives/Menu.d.svelte.ts',
      'openMenu: (anchor?: HTMLElement, restoreFocus?: HTMLElement)',
      'openMenu: (anchor?: Element, restoreFocus?: HTMLElement)',
    );
    expect(baseline).toContain(
      'openMenu: (anchor?: HTMLElement, restoreFocus?: HTMLElement) => void;',
    );
    expect(report).toContain('openMenu: (anchor?: Element, restoreFocus?: HTMLElement) => void;');
  }, 0);

  it('records an export that becomes type-only, whatever it declares', () => {
    const report = changed(
      'state/index.d.ts',
      'export { createResourceCollection }',
      'export type { createResourceCollection }',
    );
    expect(baseline).toContain('// createResourceCollection: function\n');
    expect(report).toContain('// createResourceCollection: function (type-only export)\n');
  }, 0);

  it('records a change inside a private type reached only through another private type', () => {
    // `Catalogue = typeof english`; neither is exported, and no exported text changes.
    const report = changed(
      'locale/messages.d.ts',
      'loadFailedAnnouncement: string;',
      'loadFailedAnnouncement: number;',
    );
    const exportedPart = (text) => text.split('Unexported types they use:')[0];
    expect(exportedPart(report)).toBe(exportedPart(baseline));
    expect(report).not.toBe(baseline);
    expect(report).toContain('loadFailedAnnouncement: number;');
  }, 0);

  it('emits assembled layout.css for non-Svelte exports while components import only their own CSS', () => {
    const svelteRoot = join(scratch, 'stage', 'svelte');
    const emittedLayout = readFileSync(join(svelteRoot, 'dist/layout/layout.css'), 'utf8');
    expect(emittedLayout).toBe(assembleLayoutCss());
    expect(existsSync(join(svelteRoot, 'dist/layout/space-between.css'))).toBe(true);
    expect(existsSync(join(svelteRoot, 'dist/layout/space-between.d.css.ts'))).toBe(true);
    for (const composite of ['table/ResourceTable.svelte', 'tree/TreeBody.svelte']) {
      const source = readFileSync(join(svelteRoot, 'dist', composite), 'utf8');
      expect(source, composite).toContain("import '../layout/space-between.css';");
      expect(source, composite).not.toContain('layout.css');
    }
    for (const [component, stylesheet] of [
      ['primitives/Link.svelte', './link.css'],
      ['primitives/Avatar.svelte', './avatar.css'],
    ]) {
      const source = readFileSync(join(svelteRoot, 'dist', component), 'utf8');
      expect(source, component).toContain(`import '${stylesheet}';`);
      expect(source, component).not.toContain('layout.css');
    }
    const manifest = JSON.parse(readFileSync(join(svelteRoot, 'package.json'), 'utf8'));
    expect(manifest.exports['./layout.css']).toEqual({
      types: './dist/layout/layout.css.d.ts',
      default: './dist/layout/layout.css',
    });
  });
});
