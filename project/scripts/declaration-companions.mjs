// Adds the declaration files a consumer's TypeScript needs to read hielo's packed types
// strictly (`skipLibCheck: false`) under both Bundler and Node16 resolution, with no compiler
// option of its own:
//
// - `X.d.svelte.ts`, a byte copy of each `X.svelte.d.ts` that `svelte-package` emits. Node16
//   resolves `./X.svelte` to `X.d.svelte.ts`; without it the specifier falls through to Svelte's
//   ambient `*.svelte` module and every named prop type is lost. Bundler resolution keeps using
//   `X.svelte.d.ts`, so both stay (a rename breaks both resolvers).
// - `<stem>.d.css.ts` beside each stylesheet, so the side-effect `import './layout.css'` kept in
//   the emitted declarations resolves.
// - `<file>.css.d.ts` beside each stylesheet named in the manifest's `exports`, the `types`
//   target of that export (a consumer's own import of `.d.css.ts` would need
//   `allowArbitraryExtensions`).
//
// Usage: node scripts/declaration-companions.mjs <dist directory> <package.json>
import { copyFileSync, readdirSync, readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const EMPTY = 'export {};\n';

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? files(path) : [path];
  });
}

/** The stylesheet targets of a manifest's `exports`, relative to the package root. */
export function exportedStylesheets(manifest) {
  return Object.values(manifest.exports ?? {})
    .map((target) => (typeof target === 'string' ? target : target.default))
    .filter((target) => typeof target === 'string' && target.endsWith('.css'));
}

export function addCompanions(dist, manifest) {
  for (const path of files(dist)) {
    if (path.endsWith('.svelte.d.ts')) {
      copyFileSync(path, path.replace(/\.svelte\.d\.ts$/, '.d.svelte.ts'));
    } else if (path.endsWith('.css')) {
      writeFileSync(join(dirname(path), `${basename(path, '.css')}.d.css.ts`), EMPTY);
    }
  }
  const root = dirname(dist);
  for (const target of exportedStylesheets(manifest)) {
    writeFileSync(join(root, `${target}.d.ts`), EMPTY);
  }
}

if (realpathSync(process.argv[1] ?? '.') === fileURLToPath(import.meta.url)) {
  const [dist, manifestPath] = process.argv.slice(2);
  if (dist === undefined || manifestPath === undefined) {
    console.error('usage: node scripts/declaration-companions.mjs <dist> <package.json>');
    process.exit(2);
  }
  addCompanions(resolve(dist), JSON.parse(readFileSync(manifestPath, 'utf8')));
}
