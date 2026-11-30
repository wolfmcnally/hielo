// The dependency gate, exercised exactly as the gate runs it: the checker CLI, copied
// into a temporary workspace whose graph, lockfile and install record each case builds.
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

const workspace = fileURLToPath(new URL('..', import.meta.url));
const roots = [];

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

function scratchWorkspace() {
  const root = mkdtempSync(join(tmpdir(), 'hielo-deps-'));
  roots.push(root);
  mkdirSync(join(root, 'scripts'));
  copyFileSync(
    join(workspace, 'scripts', 'check-production-deps.mjs'),
    join(root, 'scripts', 'check-production-deps.mjs'),
  );
  return root;
}

function link(target, from, name) {
  const path = join(from, 'node_modules', name);
  mkdirSync(dirname(path), { recursive: true });
  symlinkSync(target, path);
}

// An installed package in a pnpm-like store, linked into `from` under `key`.
function install(root, from, key, manifest) {
  const directory = join(
    root,
    'node_modules',
    '.store',
    `${manifest.name}@1.0.0`,
    'node_modules',
    manifest.name,
  );
  writeJson(join(directory, 'package.json'), { version: '1.0.0', ...manifest });
  link(directory, from, key);
}

function writePackage(root, directory, manifest) {
  const path = join(root, 'packages', directory);
  writeJson(join(path, 'package.json'), manifest);
  return path;
}

function library(root, manifest) {
  return writePackage(root, 'library', { name: '@hielo/library', ...manifest });
}

// A lockfile whose importers match the current manifests, and pnpm's record that the tree
// was installed from it. `installed` overrides the record to model a stale install.
function lock(root, { installed } = {}) {
  const lines = ["lockfileVersion: '9.0'", '', 'importers:', ''];
  for (const directory of readdirSync(join(root, 'packages')).sort()) {
    const manifest = JSON.parse(
      readFileSync(join(root, 'packages', directory, 'package.json'), 'utf8'),
    );
    lines.push(`  packages/${directory}:`);
    for (const field of ['dependencies', 'optionalDependencies']) {
      const entries = Object.entries(manifest[field] ?? {});
      if (entries.length > 0) {
        lines.push(`    ${field}:`);
        for (const [name, specifier] of entries) {
          lines.push(
            `      '${name}':`,
            `        specifier: ${specifier}`,
            '        version: 1.0.0',
          );
        }
      }
    }
    lines.push('');
  }
  const document = `${lines.join('\n')}\n`;
  writeFileSync(join(root, 'pnpm-lock.yaml'), `---\nlockfileVersion: env\n\n---\n${document}`);
  mkdirSync(join(root, 'node_modules', '.pnpm'), { recursive: true });
  writeFileSync(join(root, 'node_modules', '.pnpm', 'lock.yaml'), installed ?? document);
}

function runChecker(root) {
  return spawnSync(process.execPath, [join(root, 'scripts', 'check-production-deps.mjs')], {
    encoding: 'utf8',
  });
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('check-production-deps', () => {
  it('passes a clean Hielo-shaped workspace and refuses it once hielo declares react', () => {
    const root = scratchWorkspace();
    const core = writePackage(root, 'core', { name: '@wolfmcnally/hielo-core', version: '0.0.0' });
    const svelteManifest = {
      name: '@wolfmcnally/hielo',
      version: '0.0.0',
      dependencies: { '@wolfmcnally/hielo-core': 'workspace:*' },
      peerDependencies: { svelte: '^5.0.0' },
    };
    const svelte = writePackage(root, 'svelte', svelteManifest);
    link(core, svelte, '@wolfmcnally/hielo-core');
    install(root, svelte, 'svelte', { name: 'svelte' });
    lock(root);

    const clean = runChecker(root);
    expect(clean.status, clean.stderr).toBe(0);

    svelteManifest.dependencies.react = '19.0.0';
    writePackage(root, 'svelte', svelteManifest);
    lock(root);
    const refused = runChecker(root);

    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('FORBIDDEN react (dependencies): @wolfmcnally/hielo → react');
    expect(refused.stderr).not.toContain('UNRESOLVED');
  });

  it('refuses forbidden packages reached through an installed dependency, with their chains', () => {
    const root = scratchWorkspace();
    install(root, library(root, { dependencies: { widgets: '1.0.0' } }), 'widgets', {
      name: 'widgets',
      dependencies: { 'react-dom': '19' },
      peerDependencies: { '@cloudscape-design/collection-hooks': '1' },
    });
    lock(root);

    const result = runChecker(root);

    expect(result.stderr).toContain(
      'FORBIDDEN react-dom (dependencies): @hielo/library → widgets → react-dom',
    );
    expect(result.stderr).toContain(
      'FORBIDDEN @cloudscape-design/collection-hooks (peerDependencies): @hielo/library → widgets → @cloudscape-design/collection-hooks',
    );
    expect(result.status).toBe(1);
  });

  it("refuses the manual's graph-layout libraries in a package's production graph", () => {
    const root = scratchWorkspace();
    install(
      root,
      library(root, { dependencies: { 'd3-force': '3.0.0', '@msagl/core': '1.1.24' } }),
      'd3-force',
      {
        name: 'd3-force',
      },
    );
    lock(root);

    const result = runChecker(root);

    expect(result.stderr).toContain('FORBIDDEN d3-force (dependencies): @hielo/library → d3-force');
    expect(result.stderr).toContain(
      'FORBIDDEN @msagl/core (dependencies): @hielo/library → @msagl/core',
    );
    expect(result.status).toBe(1);
  });

  it('refuses react installed under another name, declared or aliased', () => {
    const root = scratchWorkspace();
    const directory = library(root, {
      dependencies: { renamed: 'npm:react@19.0.0', ui: '1.0.0' },
    });
    install(root, directory, 'ui', { name: 'react' });
    lock(root);

    const result = runChecker(root);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('FORBIDDEN react (dependencies): @hielo/library → renamed');
    expect(result.stderr).toContain('FORBIDDEN react (dependencies): @hielo/library → ui is react');
  });

  it('fails closed on every unresolved edge except an optional peer', () => {
    const root = scratchWorkspace();
    library(root, {
      dependencies: { absent: '1.0.0' },
      optionalDependencies: { 'platform-only': '1.0.0' },
      peerDependencies: { host: '1', extra: '1' },
      peerDependenciesMeta: { extra: { optional: true } },
    });
    lock(root);

    const result = runChecker(root);

    expect(result.status).toBe(1);
    expect(result.stderr.trim().split('\n')).toEqual([
      'UNRESOLVED absent (dependencies): @hielo/library → absent is not installed',
      'UNRESOLVED host (peerDependencies): @hielo/library → host is not installed',
      'UNRESOLVED platform-only (optionalDependencies): @hielo/library → platform-only is not installed',
    ]);
  });

  it('refuses a tree that was not installed from the current lockfile', () => {
    const root = scratchWorkspace();
    install(root, library(root, { dependencies: { helper: '1.0.0' } }), 'helper', {
      name: 'helper',
    });
    lock(root, { installed: "lockfileVersion: '9.0'\n\nimporters: {}\n" });

    const result = runChecker(root);

    expect(result.stderr).toContain(
      'STALE node_modules was not installed from pnpm-lock.yaml: run ./bin/setup',
    );
    expect(result.status).toBe(1);
  });

  it('refuses manifests that no longer match the lockfile', () => {
    const root = scratchWorkspace();
    const directory = library(root, { dependencies: { helper: '1.0.0' } });
    install(root, directory, 'helper', { name: 'helper' });
    lock(root);
    library(root, { dependencies: { helper: '2.0.0' } });

    const result = runChecker(root);

    expect(result.stderr).toContain(
      'STALE @hielo/library dependencies differ from pnpm-lock.yaml: run pnpm install',
    );
    expect(result.status).toBe(1);
  });

  it('ignores development dependencies and private packages', () => {
    const root = scratchWorkspace();
    library(root, { devDependencies: { react: '19' } });
    writePackage(root, 'fixture', {
      name: 'reference-fixture',
      private: true,
      dependencies: { react: '19' },
    });
    lock(root);

    const result = runChecker(root);

    expect(result.status, result.stderr).toBe(0);
  });
});
