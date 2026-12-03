// Refuses React, React DOM and Cloudscape packages in the production dependency graph of
// every publishable package of the workspace that contains this script (ADR-001, ADR-011), and
// the manual's build-time graph-layout libraries (d3-force, @msagl/core), which the workspace
// keeps as root development dependencies and must never ship. The release witness runs the
// same walk, `productionRefusals`, over the packed packages installed in an example application.
//
// The production graph is `dependencies`, `optionalDependencies` and `peerDependencies`,
// followed transitively through the installed tree; `devDependencies` never ship and are
// not followed. Each edge is refused on its declared name, on an `npm:` alias target and
// on the name of the manifest it resolves to; a forbidden declaration refuses even where
// another field shadows it. An edge that cannot be resolved fails closed, except a peer its
// declarer marks optional: a partial install must not pass as a clean graph.
//
// The installed tree is only evidence about the candidate when it was installed from the
// candidate's lockfile, and the lockfile only when it agrees with the manifests. So the check
// refuses unless pnpm's record of the installed lockfile equals the lockfile's main document
// byte for byte, and each publishable package's production specifiers equal its lockfile
// importer's. Peer versions are whatever this workspace installed.
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PRODUCTION_FIELDS = ['dependencies', 'optionalDependencies', 'peerDependencies'];

function isForbidden(name) {
  return (
    name === 'react' ||
    name === 'react-dom' ||
    name.startsWith('@cloudscape-design/') ||
    name === 'd3-force' ||
    name === '@msagl/core'
  );
}

function aliasTarget(specifier) {
  if (typeof specifier !== 'string' || !specifier.startsWith('npm:')) {
    return undefined;
  }
  const target = specifier.slice('npm:'.length);
  const versionAt = target.indexOf('@', target.startsWith('@') ? 1 : 0);
  return versionAt === -1 ? target : target.slice(0, versionAt);
}

function readManifest(directory) {
  return JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'));
}

// Node's directory search for an installed package, bounded at the workspace root so a
// node_modules above the checkout can never satisfy a dependency.
function resolveInstalled(name, fromDirectory, root) {
  for (let directory = fromDirectory; ; directory = dirname(directory)) {
    const candidate = join(directory, 'node_modules', name);
    if (existsSync(join(candidate, 'package.json'))) {
      return realpathSync(candidate);
    }
    if (directory === root || !directory.startsWith(root + sep)) {
      return undefined;
    }
  }
}

// The lockfile's main document: pnpm writes an environment document first when the package
// manager itself is locked, and records the main document as node_modules/.pnpm/lock.yaml.
export function mainLockDocument(text) {
  const separator = text.lastIndexOf('\n---\n');
  return separator === -1 ? text : text.slice(separator + '\n---\n'.length);
}

/**
 * A lockfile's records, `{ importers, packages, snapshots }`, each a map from its key to the
 * record's exact text: pnpm's fixed layout, top-level sections with two-space keys.
 */
export function lockRecords(text) {
  const main = mainLockDocument(text);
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

// `{ field: { name: specifier } }` for one importer, read from pnpm's fixed lockfile layout.
function importerSpecifiers(lockText, importer) {
  const record = lockRecords(lockText).importers?.[importer];
  if (record === undefined) {
    return undefined;
  }
  const fields = {};
  let field;
  let name;
  for (const line of record.split('\n').slice(1)) {
    const section = /^ {4}(\w+):$/.exec(line);
    const dependency = /^ {6}'?([^':]+)'?:$/.exec(line);
    const specifier = /^ {8}specifier: (.+)$/.exec(line);
    if (section) {
      field = section[1];
      fields[field] = {};
    } else if (dependency) {
      name = dependency[1];
    } else if (specifier && field && name) {
      fields[field][name] = specifier[1].replace(/^'(.*)'$/, '$1');
    }
  }
  return fields;
}

function lockRefusals(root, packages) {
  const lockPath = join(root, 'pnpm-lock.yaml');
  const installedLockPath = join(root, 'node_modules', '.pnpm', 'lock.yaml');
  if (!existsSync(lockPath) || !existsSync(installedLockPath)) {
    return ['STALE no installed lockfile record: run ./bin/setup'];
  }
  const lock = mainLockDocument(readFileSync(lockPath, 'utf8'));
  if (readFileSync(installedLockPath, 'utf8') !== lock) {
    return ['STALE node_modules was not installed from pnpm-lock.yaml: run ./bin/setup'];
  }
  const refusals = [];
  for (const directory of packages) {
    const importer = relative(root, directory).split(sep).join('/');
    const locked = importerSpecifiers(lock, importer);
    const manifest = readManifest(directory);
    for (const field of ['dependencies', 'optionalDependencies']) {
      const declared = JSON.stringify(Object.entries(manifest[field] ?? {}).sort());
      const recorded = JSON.stringify(Object.entries(locked?.[field] ?? {}).sort());
      if (declared !== recorded) {
        refusals.push(
          `STALE ${manifest.name} ${field} differ from pnpm-lock.yaml: run pnpm install`,
        );
      }
    }
  }
  return refusals;
}

function publishablePackages(root) {
  const packages = join(root, 'packages');
  return readdirSync(packages, { withFileTypes: true })
    .filter(
      (entry) => entry.isDirectory() && existsSync(join(packages, entry.name, 'package.json')),
    )
    .map((entry) => realpathSync(join(packages, entry.name)))
    .filter((directory) => readManifest(directory).private !== true)
    .sort();
}

/**
 * Refusals for the production graph reachable from each installed package directory in
 * `starts`, resolving through node_modules no higher than `root`.
 */
export function productionRefusals(starts, root) {
  const refusals = [];
  for (const start of starts) {
    const visited = new Set([start]);
    const pending = [{ directory: start, chain: [readManifest(start).name] }];
    while (pending.length > 0) {
      const { directory, chain } = pending.pop();
      const manifest = readManifest(directory);
      for (const field of PRODUCTION_FIELDS) {
        for (const [name, specifier] of Object.entries(manifest[field] ?? {})) {
          const path = [...chain, name].join(' → ');
          const target = aliasTarget(specifier);
          if (isForbidden(name) || (target !== undefined && isForbidden(target))) {
            refusals.push(`FORBIDDEN ${target ?? name} (${field}): ${path}`);
            continue;
          }
          const installed = resolveInstalled(name, directory, root);
          if (installed === undefined) {
            const optionalPeer =
              field === 'peerDependencies' &&
              manifest.peerDependenciesMeta?.[name]?.optional === true;
            if (!optionalPeer) {
              refusals.push(`UNRESOLVED ${name} (${field}): ${path} is not installed`);
            }
            continue;
          }
          const installedName = readManifest(installed).name;
          if (isForbidden(installedName)) {
            refusals.push(`FORBIDDEN ${installedName} (${field}): ${path} is ${installedName}`);
            continue;
          }
          if (!visited.has(installed)) {
            visited.add(installed);
            pending.push({ directory: installed, chain: [...chain, name] });
          }
        }
      }
    }
  }
  return refusals.sort();
}

function check(root) {
  const packages = publishablePackages(root);
  return [...lockRefusals(root, packages), ...productionRefusals(packages, root)].sort();
}

const root = realpathSync(fileURLToPath(new URL('..', import.meta.url)));
if (realpathSync(process.argv[1] ?? '.') !== fileURLToPath(import.meta.url)) {
  // Imported for productionRefusals.
} else if (process.argv.length > 2) {
  console.error('usage: node scripts/check-production-deps.mjs');
  process.exitCode = 2;
} else {
  const refusals = check(root);
  for (const refusal of refusals) {
    console.error(refusal);
  }
  if (refusals.length > 0) {
    process.exitCode = 1;
  } else {
    console.log(
      'production dependency graph clean: no React, React DOM, Cloudscape or graph-layout package (peer versions as installed in this workspace)',
    );
  }
}
