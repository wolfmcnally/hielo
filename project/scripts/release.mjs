// Builds the release tarballs of @wolfmcnally/hielo-core and @wolfmcnally/hielo without publishing
// anything.
//
// Both packages are built fresh into a temporary stage, given the requested version there (the
// committed manifests keep 0.0.0 and `workspace:*`), given their README, LICENSE and NOTICE,
// packed, and checked. The complete result, the two tarballs, SHA256SUMS and inventory.json, is
// moved into place last, so a failed run leaves nothing behind.
//
// Usage (through `./bin/pnpm run release:pack -- [--version <semver>] [--out <directory>]`):
//   --version  the release version (defaults to DEFAULT_VERSION)
//   --out      the parent of the version directory (default project/.release)
// With `--docs` it writes the manual's generated chapters instead (`release:docs`): the public
// API report from the packed declarations and the draft release notes from the changesets.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
  realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

import { apiReport } from './api-report.mjs';
import { addCompanions } from './declaration-companions.mjs';

export const PROJECT = resolve(fileURLToPath(new URL('..', import.meta.url)));
export const DEFAULT_VERSION = '0.4.0';
// Semantic Versioning 2.0.0 (semver.org's recommended expression).
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
const PACKAGES = [
  { name: '@wolfmcnally/hielo-core', directory: 'packages/core' },
  { name: '@wolfmcnally/hielo', directory: 'packages/svelte' },
];
const TOP_LEVEL = new Set(['package.json', 'README.md', 'LICENSE', 'NOTICE']);
const bin = (name) => join(PROJECT, 'node_modules', '.bin', name);
const sha256 = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
const toPosix = (path) => path.split(sep).join('/');

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8' });
  if (result.error !== undefined || result.status !== 0) {
    throw new Error(
      `${[command, ...args].join(' ')} failed (${result.error?.message ?? `exit ${result.status}`})\n${result.stdout}${result.stderr}`,
    );
  }
  return result.stdout;
}

/** The pnpm this script was started by; never another one on PATH. */
function pnpm(args, cwd) {
  const exec = process.env.npm_execpath;
  if (exec === undefined) {
    throw new Error('run through ./bin/pnpm run (npm_execpath is unset)');
  }
  return /\.[cm]?js$/.test(exec)
    ? run(process.execPath, [exec, ...args], cwd)
    : run(exec, args, cwd);
}

export function files(directory) {
  return readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? files(path) : [path];
    })
    .sort();
}

/** Builds both packages into `stage/<core|svelte>` at `version`, ready to pack. */
export function stage(version, into) {
  run(process.execPath, [join(PROJECT, 'scripts/theme.mjs'), '--check'], PROJECT);
  run(process.execPath, [join(PROJECT, 'scripts/layout-css.mjs'), '--check'], PROJECT);
  for (const { directory } of PACKAGES) {
    const target = join(into, directory.slice('packages/'.length));
    const manifest = JSON.parse(readFileSync(join(PROJECT, directory, 'package.json'), 'utf8'));
    if (directory === 'packages/core') {
      run(
        bin('tsc'),
        ['-p', 'tsconfig.build.json', '--outDir', join(target, 'dist')],
        join(PROJECT, directory),
      );
    } else {
      // svelte-package keeps its scratch in `<cwd>/.svelte-kit/__package__`; run from a
      // directory of this stage's own, so another packaging of the same package (the layout
      // package test, a workspace build) cannot share it.
      const source = join(PROJECT, directory);
      const cwd = join(into, '.svelte-package');
      mkdirSync(cwd, { recursive: true });
      cpSync(join(source, 'package.json'), join(cwd, 'package.json'));
      run(
        bin('svelte-package'),
        [
          '-i',
          join(source, 'src/lib'),
          '-o',
          join(target, 'dist'),
          '--tsconfig',
          join(source, 'tsconfig.json'),
        ],
        cwd,
      );
      addCompanions(join(target, 'dist'), manifest);
    }
    manifest.version = version;
    delete manifest.scripts;
    delete manifest.devDependencies;
    if (manifest.dependencies?.['@wolfmcnally/hielo-core'] !== undefined) {
      manifest.dependencies['@wolfmcnally/hielo-core'] = version;
    }
    writeFileSync(join(target, 'package.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    cpSync(join(PROJECT, directory, 'README.md'), join(target, 'README.md'));
    cpSync(join(PROJECT, 'LICENSE'), join(target, 'LICENSE'));
    cpSync(join(PROJECT, 'NOTICE'), join(target, 'NOTICE'));
  }
}

/** Relative module specifiers of a packed module, through the compiler's own pre-processor. */
function relativeImports(text) {
  const { importedFiles } = ts.preProcessFile(text, true, true);
  return importedFiles.map((file) => file.fileName).filter((name) => /^\.{1,2}\//.test(name));
}

function resolvesInside(root, from, specifier) {
  const target = resolve(dirname(from), specifier);
  if (!toPosix(relative(root, target)).match(/^(?!\.\.\/)/)) {
    return false;
  }
  const candidates = [target];
  if (from.endsWith('.d.ts') && target.endsWith('.js')) {
    candidates.push(target.replace(/\.js$/, '.d.ts'));
  }
  return candidates.some((path) => existsSync(path) && statSync(path).isFile());
}

/**
 * Refusals for one extracted tarball (`root` is its `package/` directory): members outside the
 * allowlist, source maps and source-map links, test or playground files, unresolved `exports`
 * and entry targets, relative imports that leave the package or name nothing, license files
 * that differ from the project's, and an internal dependency on another version.
 */
export function checkPackage(root, { version, project = PROJECT }) {
  const refusals = [];
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const name = manifest.name;
  for (const path of files(root)) {
    const member = toPosix(relative(root, path));
    if (!TOP_LEVEL.has(member) && !member.startsWith('dist/')) {
      refusals.push(`${name}: ${member} is not an allowed member`);
      continue;
    }
    if (member.endsWith('.map')) {
      refusals.push(`${name}: ${member} is a source map`);
    }
    if (/(^|\/)(test|tests|__tests__|fixtures|playground)(\/|$)|\.(test|spec)\./.test(member)) {
      refusals.push(`${name}: ${member} is test or playground code`);
    }
    if (
      /\.(js|ts|svelte|css)$/.test(member) &&
      readFileSync(path, 'utf8').includes('sourceMappingURL')
    ) {
      refusals.push(`${name}: ${member} links a source map`);
    }
    if (/\.(js|ts|svelte)$/.test(member)) {
      const text = readFileSync(path, 'utf8');
      if (member.endsWith('.ts') && !member.endsWith('.d.ts') && !/\.d\.[a-z]+\.ts$/.test(member)) {
        refusals.push(`${name}: ${member} is TypeScript source`);
      }
      for (const specifier of relativeImports(text)) {
        if (!resolvesInside(root, path, specifier)) {
          refusals.push(`${name}: ${member} imports ${specifier}, which is not in the package`);
        }
      }
    }
  }
  const targets = [manifest.types, manifest.svelte, manifest.main, manifest.module].filter(Boolean);
  for (const [key, entry] of Object.entries(manifest.exports ?? {})) {
    // Every export names its declarations, so a consumer's compiler never falls back to `any`.
    if (typeof entry !== 'object' || entry === null || typeof entry.types !== 'string') {
      refusals.push(`${name}: export ${key} has no types condition`);
    }
    targets.push(...(typeof entry === 'string' ? [entry] : Object.values(entry ?? {})));
  }
  if (Object.keys(manifest.exports ?? {}).length === 0) {
    refusals.push(`${name}: no exports`);
  }
  for (const target of targets) {
    const path = resolve(root, target);
    const inside = !toPosix(relative(root, path)).startsWith('../');
    if (!inside || !existsSync(path) || !statSync(path).isFile()) {
      refusals.push(`${name}: ${target} (an entry point) is not a file in the package`);
    }
  }
  for (const file of ['LICENSE', 'NOTICE']) {
    const packed = join(root, file);
    if (!existsSync(packed) || sha256(packed) !== sha256(join(project, file))) {
      refusals.push(`${name}: ${file} is missing or differs from the project's`);
    }
  }
  if (manifest.version !== version) {
    refusals.push(`${name}: version ${manifest.version}, expected ${version}`);
  }
  const internal = manifest.dependencies?.['@wolfmcnally/hielo-core'];
  if (name === '@wolfmcnally/hielo' ? internal !== version : internal !== undefined) {
    refusals.push(
      `${name}: depends on @wolfmcnally/hielo-core ${internal}, expected ${name === '@wolfmcnally/hielo' ? `exactly ${version}` : 'no such dependency'}`,
    );
  }
  return refusals;
}

function extract(tarball, into) {
  mkdirSync(into, { recursive: true });
  run('tar', ['-xzf', tarball, '-C', into], into);
  return join(into, 'package');
}

/** Stages, packs and checks; returns the scratch directory holding the tarballs. */
export function build(version) {
  if (!SEMVER.test(version)) {
    throw new Error(`not a semantic version: ${version}`);
  }
  const scratch = mkdtempSync(join(tmpdir(), 'hielo-release-'));
  try {
    return buildIn(scratch, version);
  } catch (error) {
    rmSync(scratch, { recursive: true, force: true });
    throw error;
  }
}

function buildIn(scratch, version) {
  const staged = join(scratch, 'stage');
  const output = join(scratch, version);
  mkdirSync(output, { recursive: true });
  stage(version, staged);
  for (const { directory } of PACKAGES) {
    pnpm(
      [
        '--dir',
        join(staged, directory.slice('packages/'.length)),
        'pack',
        '--pack-destination',
        output,
      ],
      PROJECT,
    );
  }
  const inventory = { version, packages: [] };
  const refusals = [];
  for (const tarball of readdirSync(output)
    .filter((name) => name.endsWith('.tgz'))
    .sort()) {
    const root = extract(join(output, tarball), join(scratch, 'extract', tarball));
    refusals.push(...checkPackage(root, { version }));
    inventory.packages.push({
      name: JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).name,
      tarball,
      sha256: sha256(join(output, tarball)),
      members: files(root).map((path) => ({
        path: toPosix(relative(root, path)),
        size: statSync(path).size,
        sha256: sha256(path),
      })),
    });
  }
  const names = inventory.packages
    .map((entry) => entry.name)
    .sort()
    .join(', ');
  if (
    names !==
    PACKAGES.map((entry) => entry.name)
      .sort()
      .join(', ')
  ) {
    refusals.push(
      `expected the tarballs of ${PACKAGES.map((entry) => entry.name).join(' and ')}, found ${names}`,
    );
  }
  if (refusals.length > 0) {
    throw new Error(`RELEASE REFUSED\n${refusals.join('\n')}`);
  }
  writeFileSync(
    join(output, 'SHA256SUMS'),
    inventory.packages.map((entry) => `${entry.sha256}  ${entry.tarball}\n`).join(''),
  );
  writeFileSync(join(output, 'inventory.json'), `${JSON.stringify(inventory, null, 2)}\n`);
  return { scratch, output, extracted: join(scratch, 'extract') };
}

/** The draft release notes: every changeset's summary, by file name, under its packages. */
export function releaseNotes(version, changesets = join(PROJECT, '.changeset')) {
  const lines = [
    '# Release Notes',
    '',
    `Draft notes for ${version}, generated from the unreleased changesets by \`./bin/pnpm run release:docs\`. The changelog itself is written by changesets when the operator releases.`,
    '',
  ];
  for (const name of readdirSync(changesets)
    .filter((file) => file.endsWith('.md') && file !== 'README.md')
    .sort()) {
    const text = readFileSync(join(changesets, name), 'utf8');
    const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
    if (match === null) {
      throw new Error(`${name}: no changeset frontmatter`);
    }
    const packages = [...match[1].matchAll(/^['"]?(@wolfmcnally\/hielo(?:-core)?)['"]?:\s*(\w+)/gm)]
      .map(([, pkg, bump]) => `${pkg} (${bump})`)
      .join(', ');
    lines.push(`## ${name.slice(0, -3)}`, '', `Packages: ${packages}.`, '', match[2].trim(), '');
  }
  return lines.join('\n');
}

export const API_REPORT = join(PROJECT, 'docs/src/architecture/public_api.md');
export const RELEASE_NOTES = join(PROJECT, 'docs/src/architecture/release_notes.md');

/** The generated chapters for a built release, as [path, text] pairs. */
export function generatedChapters(built, version) {
  const roots = readdirSync(built.extracted)
    .sort()
    .map((tarball) => join(built.extracted, tarball, 'package'));
  return [
    [API_REPORT, apiReport(roots)],
    [RELEASE_NOTES, releaseNotes(version)],
  ];
}

function option(argv, name, fallback) {
  const at = argv.indexOf(name);
  if (at === -1) return fallback;
  if (argv[at + 1] === undefined || argv[at + 1].startsWith('--')) {
    throw new Error(`${name} needs a value`);
  }
  return argv[at + 1];
}

if (realpathSync(process.argv[1] ?? '.') === fileURLToPath(import.meta.url)) {
  try {
    const argv = process.argv.slice(2).filter((arg) => arg !== '--');
    const version = option(argv, '--version', DEFAULT_VERSION);
    const out = resolve(option(argv, '--out', join(PROJECT, '.release')));
    const final = join(out, version);
    if (!argv.includes('--docs') && existsSync(final)) {
      throw new Error(`${final} already exists; remove it or choose another version`);
    }
    const built = build(version);
    try {
      if (argv.includes('--docs')) {
        for (const [path, text] of generatedChapters(built, version)) {
          writeFileSync(path, text);
          console.log(`wrote ${relative(PROJECT, path)}`);
        }
      } else {
        // Copied beside the destination first, then renamed into place in one step.
        mkdirSync(out, { recursive: true });
        const partial = mkdtempSync(join(out, `.partial-${version}-`));
        try {
          cpSync(built.output, partial, { recursive: true });
          renameSync(partial, final);
        } finally {
          rmSync(partial, { recursive: true, force: true });
        }
        console.log(`release ${version}: ${relative(PROJECT, final) || final}`);
      }
    } finally {
      rmSync(built.scratch, { recursive: true, force: true });
    }
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
