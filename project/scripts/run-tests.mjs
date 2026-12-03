// The product suite: Vitest, then the Playwright browser suite, then the manual's browser suite.
// The repository's test command calls this through the workspace `test` script with arguments
// relative to project/.
//
// Three forms:
// - No arguments: the whole suite. The manual's suite runs against the built manual named by the
//   absolute path in HIELO_MANUAL_DIR; building it needs the repository's docs toolchain, which
//   is outside this workspace, so the caller builds it and passes the path.
// - `--selection <manifest.json>`: exactly the members of a test selection manifest. Every member
//   must be a test the runners discover, and the exact filters for each lane must list exactly
//   the expected cases, before any lane starts; afterwards every case of every project must have
//   run once, passed or failed, or been skipped only where test-map.json says it intentionally is.
// - Anything else: the runner is chosen from file selectors alone, arguments that name an
//   existing test file or directory. When every selector is under apps/playground/e2e/, the raw
//   argument list goes to Playwright; when none is, to Vitest. Options and their values (such as
//   `--grep <title>` or `--trace on`) pass through untouched. Selectors naming both suites are
//   refused.
//
// A child that exits 124, 128 or above, or by a signal, is incomplete: the run stops there with
// that status, ahead of any earlier failure and before its report is read.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  bin,
  DiscoveryError,
  fileFilter,
  filesTitleGrep,
  incomplete,
  IncompleteRun,
  listPlaywright,
  listVitest,
  listVitestCases,
  MANUAL_CONFIG,
  PLAYWRIGHT_CONFIG,
  playwrightCases,
  RUN_ONCE,
  SUITES,
} from './test-discovery.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const BROWSER_SUITE = /^(\.\/)?apps\/playground\/e2e(\/|$)/;
const SCHEMA = 'agentic.test-selection.v1';
// While false, a whole run without a built manual says so loudly and still passes on the other
// two lanes. Set it to true once every caller builds the manual, so that a whole run can never
// leave the manual's suite out.
export const MANUAL_REQUIRED = true;

export class SelectionMismatch extends Error {}

const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const identity = (test) => `${test.file}\t${test.title}\t${test.project}`;

/** The members of a manifest's text, grouped by runner; throws SelectionMismatch. */
export function parseManifest(text) {
  let manifest;
  try {
    manifest = JSON.parse(text);
  } catch {
    throw new SelectionMismatch('manifest is not JSON');
  }
  const { schema, members, count, digest } = manifest ?? {};
  if (schema !== SCHEMA) throw new SelectionMismatch(`manifest schema ${JSON.stringify(schema)}`);
  if (!Array.isArray(members) || !members.every((member) => typeof member === 'string')) {
    throw new SelectionMismatch('manifest members are not a string list');
  }
  if (count !== members.length) {
    throw new SelectionMismatch(`manifest count ${count} for ${members.length} members`);
  }
  if (digest !== sha256(members.join('\n'))) throw new SelectionMismatch('manifest digest');
  if (new Set(members).size !== members.length) throw new SelectionMismatch('duplicate member');
  const groups = { vitest: [], e2e: [], manual: [] };
  for (const member of members) {
    const match = /^(vitest|e2e|manual) ([^\t]+)(?:\t([^\t]+))?$/.exec(member);
    const [, kind, file, title] = match ?? [];
    const valid =
      match !== null &&
      (kind === 'manual'
        ? title !== undefined && file.startsWith(SUITES.manual)
        : title === undefined) &&
      (kind !== 'e2e' || file.startsWith(SUITES.e2e));
    if (!valid) throw new SelectionMismatch(`malformed member ${JSON.stringify(member)}`);
    groups[kind].push(kind === 'manual' ? { file, title } : file);
  }
  return groups;
}

/** The differences between what was expected and what happened, as printable details. */
export function differences(expected, actual) {
  const want = new Set(expected);
  const got = new Set(actual);
  return [
    ...[...want].filter((item) => !got.has(item)).map((item) => `not run: ${item}`),
    ...[...got].filter((item) => !want.has(item)).map((item) => `not requested: ${item}`),
  ];
}

/** Why each reported Playwright case did not run exactly once to a terminal result, if it did not. */
export function caseProblems(cases, skips) {
  const allowed = new Set(
    skips.flatMap((skip) =>
      skip.projects.map((project) => `${skip.file}\t${skip.title}\t${project}`),
    ),
  );
  const problems = [];
  for (const test of cases) {
    const [status] = test.results;
    if (test.results.length === 0) problems.push(`no result: ${identity(test)}`);
    else if (test.results.length > 1) problems.push(`retried: ${identity(test)}`);
    else if (status === 'skipped' && !allowed.has(identity(test))) {
      problems.push(`skipped: ${identity(test)}`);
    } else if (!['passed', 'failed', 'timedOut', 'skipped'].includes(status)) {
      problems.push(`${status}: ${identity(test)}`);
    }
  }
  return problems;
}

/**
 * Why a Vitest report does not show exactly the expected cases, each passed or failed. A case is
 * "<file>:<line>:<column>" of its source, as both the list and the report give it.
 */
export function vitestProblems(report, expected) {
  const reported = [];
  const problems = [];
  for (const file of report?.testResults ?? []) {
    const name = file.name.slice(root.length);
    for (const test of file.assertionResults ?? []) {
      reported.push(`${name}:${test.location?.line}:${test.location?.column}`);
      if (test.status !== 'passed' && test.status !== 'failed') {
        problems.push(`${test.status}: ${name} › ${test.fullName}`);
      }
    }
  }
  return [...differences(expected, reported), ...problems];
}

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  if (result.error) {
    console.error(`run-tests: could not start ${command}: ${result.error.message}`);
    return { status: 1 };
  }
  return result;
}

function exitWith(result) {
  if (result.signal) {
    process.kill(process.pid, result.signal);
  }
  process.exit(result.status ?? 1);
}

function manualDirectory() {
  const directory = process.env.HIELO_MANUAL_DIR;
  return directory !== undefined && isAbsolute(directory) ? directory : null;
}

/** Picks an unused loopback port so concurrent test runs do not collide, or undefined if binding is unavailable. */
function allocateLoopbackPort() {
  return new Promise((resolve) => {
    const server = createServer();
    server.unref();
    server.once('error', () => resolve(undefined));
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address !== null ? address.port : undefined;
      server.close(() => resolve(port));
    });
  });
}

async function playwrightPortEnv(kind) {
  if (process.env.RUN_TESTS_BIN_DIR) return {};
  const key = kind === 'manual' ? 'HIELO_MANUAL_PORT' : 'HIELO_E2E_PORT';
  if (process.env[key]) return {};
  const port = await allocateLoopbackPort();
  return port === undefined ? {} : { [key]: String(port) };
}

async function runWhole() {
  const results = [];
  const lane = (command, args, env = {}) => {
    const result = run(command, args, env);
    if (incomplete(result)) exitWith(result);
    results.push(result);
  };
  lane(bin(root, 'vitest'), ['run']);
  lane(bin(root, 'playwright'), ['test', '-c', PLAYWRIGHT_CONFIG], await playwrightPortEnv('e2e'));
  if (manualDirectory() === null) {
    console.error(
      'run-tests: MANUAL LANE NOT RUN: HIELO_MANUAL_DIR does not name the built manual',
    );
    if (MANUAL_REQUIRED) results.push({ status: 1 });
  } else {
    lane(bin(root, 'playwright'), ['test', '-c', MANUAL_CONFIG], await playwrightPortEnv('manual'));
  }
  exitWith(results.find((result) => result.status !== 0) ?? { status: 0 });
}

/** One runner over a selection; its JSON report, or null when it wrote none that parses. */
async function runReported(kind, args) {
  const directory = mkdtempSync(join(tmpdir(), 'hielo-run-'));
  const output = join(directory, 'report.json');
  try {
    const result =
      kind === 'vitest'
        ? run(bin(root, 'vitest'), [
            'run',
            '--retry=0',
            '--includeTaskLocation',
            '--reporter=default',
            '--reporter=json',
            `--outputFile.json=${output}`,
            ...args,
          ])
        : run(bin(root, 'playwright'), ['test', ...args, ...RUN_ONCE, '--reporter=list,json'], {
            ...(await playwrightPortEnv(kind)),
            PLAYWRIGHT_JSON_OUTPUT_FILE: output,
          });
    // An incomplete child's report is never read: its status is the run's.
    if (incomplete(result)) exitWith(result);
    let report = null;
    try {
      report = JSON.parse(readFileSync(output, 'utf8'));
    } catch {
      report = null;
    }
    return { result, report };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

function refuse(details) {
  for (const detail of details) console.error(`TEST SELECTION MISMATCH ${detail}`);
  process.exit(1);
}

/**
 * Every lane's exact arguments and expected cases, checked against discovery and against the
 * runners' own dry listing of those arguments; refuses before anything runs.
 */
function preflight(groups) {
  const problems = [];
  const discovered = {
    vitest: groups.vitest.length > 0 ? listVitest(root) : [],
    e2e: groups.e2e.length > 0 ? listPlaywright(root, 'e2e') : [],
    manual: groups.manual.length > 0 ? listPlaywright(root, 'manual') : [],
  };
  for (const file of groups.vitest) {
    if (!discovered.vitest.includes(file)) problems.push(`not discovered: vitest ${file}`);
  }
  for (const file of groups.e2e) {
    if (!discovered.e2e.some((test) => test.file === file))
      problems.push(`not discovered: e2e ${file}`);
  }
  for (const { file, title } of groups.manual) {
    if (!discovered.manual.some((test) => test.file === file && test.title === title)) {
      problems.push(`not discovered: manual ${file}\t${title}`);
    }
  }
  if (problems.length > 0) refuse(problems);
  const lanes = [];
  const unique = (kind, keys) => {
    const seen = new Set();
    for (const key of keys) {
      if (seen.has(key)) problems.push(`ambiguous ${kind} identity: ${key}`);
      seen.add(key);
    }
    return keys;
  };
  if (groups.vitest.length > 0) {
    const expected = listVitestCases(root, groups.vitest);
    const files = [...new Set(expected.map((key) => key.replace(/:[^:]*:[^:]*$/, '')))];
    problems.push(...differences(groups.vitest, files).map((d) => `filter ${d}`));
    lanes.push({ kind: 'vitest', args: groups.vitest, expected: [...new Set(expected)] });
  }
  if (groups.e2e.length > 0) {
    const args = ['-c', PLAYWRIGHT_CONFIG, ...groups.e2e.map(fileFilter)];
    const expected = discovered.e2e.filter((test) => groups.e2e.includes(test.file)).map(identity);
    const listed = unique(
      'e2e',
      listPlaywright(root, 'e2e', groups.e2e.map(fileFilter)).map(identity),
    );
    problems.push(...differences(expected, listed).map((d) => `filter ${d}`));
    lanes.push({ kind: 'e2e', args, expected });
  }
  if (groups.manual.length > 0) {
    const byFile = new Map();
    for (const { file, title } of groups.manual) {
      if (!byFile.has(file)) byFile.set(file, []);
      byFile.get(file).push(title);
    }
    const filters = [
      ...[...byFile.keys()].map(fileFilter),
      '--grep',
      filesTitleGrep('manual', byFile),
    ];
    const expected = discovered.manual
      .filter((test) => byFile.get(test.file)?.includes(test.title))
      .map(identity);
    const listed = unique('manual', listPlaywright(root, 'manual', filters).map(identity));
    problems.push(...differences(expected, listed).map((d) => `filter ${d}`));
    lanes.push({ kind: 'manual', args: ['-c', MANUAL_CONFIG, ...filters], expected });
  }
  if (problems.length > 0) refuse(problems);
  return lanes;
}

async function runSelection(path) {
  let groups;
  try {
    groups = parseManifest(readFileSync(path, 'utf8'));
  } catch (error) {
    refuse([
      error instanceof SelectionMismatch ? error.message : `unreadable manifest: ${error.message}`,
    ]);
  }
  if (groups.manual.length > 0 && manualDirectory() === null) {
    refuse(['manual members need HIELO_MANUAL_DIR naming the built manual']);
  }
  const total = groups.vitest.length + groups.e2e.length + groups.manual.length;
  if (total === 0) {
    console.log('TEST SELECTION RAN nothing: the manifest is empty');
    process.exit(0);
  }
  let lanes;
  try {
    lanes = preflight(groups);
  } catch (error) {
    // An interrupted listing is incomplete, ahead of any refusal.
    if (error instanceof IncompleteRun) exitWith(error.result);
    if (!(error instanceof DiscoveryError)) throw error;
    refuse([error.message]);
  }
  const skips = JSON.parse(readFileSync(join(root, 'scripts/test-map.json'), 'utf8')).skips ?? [];
  const results = [];
  const problems = [];
  for (const lane of lanes) {
    const { result, report } = await runReported(lane.kind, lane.args);
    results.push(result);
    if (report === null) {
      problems.push(`${lane.kind} wrote no readable report`);
    } else if (lane.kind === 'vitest') {
      problems.push(...vitestProblems(report, lane.expected));
    } else {
      const cases = playwrightCases(report, SUITES[lane.kind]);
      // An interrupted case did not complete, whatever the child's status said.
      if (cases.some((test) => test.results.includes('interrupted'))) exitWith({ status: 130 });
      problems.push(...differences(lane.expected, cases.map(identity)));
      problems.push(...caseProblems(cases, skips));
    }
  }
  for (const detail of problems) console.error(`TEST SELECTION MISMATCH ${detail}`);
  const failed = results.find((result) => result.status !== 0);
  if (failed) exitWith(failed);
  if (problems.length > 0) process.exit(1);
  console.log(
    `TEST SELECTION RAN vitest ${groups.vitest.length} e2e ${groups.e2e.length} manual ${groups.manual.length}`,
  );
  process.exit(0);
}

// A file selector names a test path that exists; an option's value (`on`, a title) does not.
function selectors(args) {
  return args.filter((arg) => !arg.startsWith('-') && existsSync(join(root, arg)));
}

async function main(args) {
  if (args.length === 0) await runWhole();
  if (args[0] === '--selection') {
    if (args.length !== 2) {
      console.error('run-tests: --selection takes exactly one manifest path');
      process.exit(2);
    }
    await runSelection(args[1]);
  }
  const files = selectors(args);
  const browser = files.filter((file) => BROWSER_SUITE.test(file));
  if (browser.length > 0 && browser.length < files.length) {
    console.error(
      'run-tests: these selectors name both the Vitest and the browser suites; run them separately',
    );
    process.exit(2);
  } else if (browser.length > 0) {
    exitWith(
      run(
        bin(root, 'playwright'),
        ['test', '-c', PLAYWRIGHT_CONFIG, ...args],
        await playwrightPortEnv('e2e'),
      ),
    );
  } else {
    exitWith(run(bin(root, 'vitest'), ['run', ...args]));
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main(process.argv.slice(2));
}
