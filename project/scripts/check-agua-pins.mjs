// Hielo pins Agua by exact published version and resolves one instance of each package.
//
// Refuses a manifest whose Agua edges are not exactly the expected names at the pinned version, an
// importer that resolves a different instance from the workspace's, a Color that does not use
// the workspace's Numeric peer, and more than one Zod under the Agua packages.
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const AGUA_VERSION = '0.2.0';
export const ZOD_VERSION = '4.1.5';
export const AGUA_NAMES = ['@wolfmcnally/color', '@wolfmcnally/istring', '@wolfmcnally/numeric'];

const manifest = (path) => {
  const url = new URL(`../${path}`, import.meta.url);
  return { url, ...JSON.parse(readFileSync(url, 'utf8')) };
};
export const aguaEdges = (record = {}) =>
  Object.fromEntries(
    Object.entries(record)
      .filter(([name]) => AGUA_NAMES.includes(name))
      .sort(([a], [b]) => a.localeCompare(b)),
  );
const pinned = (names) =>
  Object.fromEntries(
    [...names].sort((a, b) => a.localeCompare(b)).map((name) => [name, AGUA_VERSION]),
  );
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function checkAguaPins() {
  const root = manifest('package.json');
  if (!same(aguaEdges(root.devDependencies), pinned(AGUA_NAMES))) {
    throw new Error(
      `The workspace does not pin exactly ${AGUA_NAMES.join(', ')} at ${AGUA_VERSION}`,
    );
  }
  const workspace = createRequire(root.url);
  const resolved = new Map(AGUA_NAMES.map((name) => [name, workspace.resolve(name)]));
  // The packages export only their entry point, so the manifest is read from the entry's directory.
  for (const [name, entry] of resolved) {
    const at = entry.lastIndexOf(`/node_modules/${name}/`);
    const { version } = JSON.parse(
      readFileSync(`${entry.slice(0, at)}/node_modules/${name}/package.json`, 'utf8'),
    );
    if (version !== AGUA_VERSION) {
      throw new Error(`${name} resolves ${version}, not ${AGUA_VERSION}`);
    }
  }

  for (const [path, names] of [
    ['packages/svelte/package.json', ['@wolfmcnally/color', '@wolfmcnally/istring']],
    ['apps/playground/package.json', AGUA_NAMES],
  ]) {
    const { url, dependencies, devDependencies, peerDependencies } = manifest(path);
    if (
      !same(aguaEdges(dependencies), pinned(names)) ||
      Object.keys({ ...aguaEdges(devDependencies), ...aguaEdges(peerDependencies) }).length > 0
    ) {
      throw new Error(`${path} does not declare exactly ${names.join(', ')} at ${AGUA_VERSION}`);
    }
    const importer = createRequire(url);
    for (const name of names) {
      if (importer.resolve(name) !== resolved.get(name)) {
        throw new Error(`${path} does not resolve the workspace's instance of ${name}`);
      }
    }
  }

  const fromColor = createRequire(resolved.get('@wolfmcnally/color'));
  if (fromColor.resolve('@wolfmcnally/numeric') !== resolved.get('@wolfmcnally/numeric')) {
    throw new Error('Color does not resolve the workspace Numeric peer');
  }
  const zodManifests = new Set(
    [...resolved.values()].map((entry) => createRequire(entry).resolve('zod/package.json')),
  );
  if (
    zodManifests.size !== 1 ||
    JSON.parse(readFileSync([...zodManifests][0], 'utf8')).version !== ZOD_VERSION
  ) {
    throw new Error(`Agua does not resolve one Zod ${ZOD_VERSION} instance`);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkAguaPins();
}
