// Refuses a playground import of anything but the packages' public entry points (the release
// packages phase, decision 8): the playground resolves @wolfmcnally/hielo-core and hielo to source
// through aliases, so a deep path would work there and break for every real consumer.
//
// Every `.ts` (declarations included), `.js` and `.svelte` file under apps/playground/src is
// read with the module graph's reader (scripts, component markup, re-exports, literal
// `import()`), type-only specifiers included, and every `.css` file's `@import`s. Refused: a workspace-package specifier that is not a key of its package's
// `exports`; a relative specifier that resolves into `packages/`; an `import()` whose target
// cannot be known. Exit status: 0 pass, 1 refused, 2 the check could not run.
//
// Usage: node scripts/check-playground-imports.mjs [--root <workspace>]
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { isWorkspaceSpecifier, specifiersOf } from './module-graph.mjs';

const toPosix = (path) => path.split(sep).join('/');

function sources(root, directory) {
  return readdirSync(join(root, directory), { withFileTypes: true }).flatMap((entry) => {
    const path = toPosix(join(directory, entry.name));
    if (entry.isDirectory()) return sources(root, path);
    return /\.(ts|js|svelte|css)$/.test(entry.name) ? [path] : [];
  });
}

/** The public specifiers of the workspace packages: `@wolfmcnally/hielo`, `@wolfmcnally/hielo/state`, … */
function publicSpecifiers(root) {
  const names = new Set();
  for (const entry of readdirSync(join(root, 'packages'), { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifest = JSON.parse(
      readFileSync(join(root, 'packages', entry.name, 'package.json'), 'utf8'),
    );
    for (const key of Object.keys(manifest.exports ?? {})) {
      names.add(key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`);
    }
  }
  return names;
}

/** A stylesheet's `@import` specifiers, as [specifier, line] pairs. */
function cssImports(root, file) {
  const text = readFileSync(join(root, file), 'utf8');
  return [...text.matchAll(/@import\s+(?:url\(\s*)?['"]?([^'")\s;]+)/g)].map((match) => [
    match[1],
    text.slice(0, match.index).split('\n').length,
  ]);
}

export function refusals(root) {
  const allowed = publicSpecifiers(root);
  const found = [];
  for (const file of sources(root, 'apps/playground/src')) {
    const specifiers = file.endsWith('.css')
      ? cssImports(root, file)
      : specifiersOf(root, file, { keepTypes: true });
    for (const [specifier, line] of specifiers) {
      const at = `${file}:${line}`;
      if (specifier === null) {
        found.push(`${at}: an import() whose target cannot be known`);
      } else if (isWorkspaceSpecifier(specifier) && !allowed.has(specifier)) {
        found.push(`${at}: ${specifier} is not a public entry point`);
      } else if (specifier.startsWith('.')) {
        const target = toPosix(relative(root, resolve(root, dirname(file), specifier)));
        if (target === 'packages' || target.startsWith('packages/')) {
          found.push(`${at}: ${specifier} reaches into ${target}`);
        }
      }
    }
  }
  return found;
}

if (realpathSync(process.argv[1] ?? '.') === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const at = argv.indexOf('--root');
  let found;
  try {
    found = refusals(
      resolve(at === -1 ? fileURLToPath(new URL('..', import.meta.url)) : argv[at + 1]),
    );
  } catch (error) {
    console.error(`PLAYGROUND IMPORTS ERROR ${error.message}`);
    process.exit(2);
  }
  if (found.length > 0) {
    console.error(['PLAYGROUND IMPORTS FAIL', ...found].join('\n'));
    process.exit(1);
  }
  console.log('PLAYGROUND IMPORTS PASS only public entry points');
}
