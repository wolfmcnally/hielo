// What the product's test runners would run, read from their own list modes, and what a
// Playwright JSON report says ran. Shared by the test selector and the test runner.
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const PLAYWRIGHT_CONFIG = 'apps/playground/playwright.config.ts';
export const MANUAL_CONFIG = 'docs/browser/playwright.config.mjs';
export const SUITES = { e2e: 'apps/playground/e2e/', manual: 'docs/browser/' };
// Every case runs exactly once, whatever a configuration says.
export const RUN_ONCE = ['--retries=0', '--repeat-each=1'];

/** A runner executable. RUN_TESTS_BIN_DIR substitutes stand-in runners in the runner's own tests. */
export function bin(root, name) {
  return join(process.env.RUN_TESTS_BIN_DIR ?? join(root, 'node_modules/.bin'), name);
}

export class DiscoveryError extends Error {}

/** A child that did not complete: a signal, 124, or 128 and above. */
export const incomplete = (result) =>
  Boolean(result.signal) || result.status === 124 || (result.status ?? 0) >= 128;

/** A listing child that did not complete; its status is the run's, ahead of any refusal. */
export class IncompleteRun extends Error {
  constructor(result) {
    super(`a runner listing did not complete (${result.signal ?? result.status})`);
    this.result = result;
  }
}

function listed(root, command, args, env = {}) {
  const result = spawnSync(bin(root, command), args, {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, ...env },
    maxBuffer: 1 << 28,
  });
  if (incomplete(result)) throw new IncompleteRun(result);
  try {
    return { status: result.status, report: JSON.parse(result.stdout) };
  } catch {
    const detail = (result.stderr || result.error?.message || '').trim().slice(0, 200);
    throw new DiscoveryError(`${command} list failed (${result.status}): ${detail}`);
  }
}

/** Every case in a Playwright JSON report: file, title path joined by " › ", project, results. */
export function playwrightCases(report, directory) {
  const found = [];
  const visit = (suite, file, path) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        found.push({
          file,
          title: [...path, spec.title].join(' › '),
          project: test.projectName,
          results: (test.results ?? []).map((result) => result.status),
        });
      }
    }
    for (const child of suite.suites ?? []) visit(child, file, [...path, child.title]);
  };
  for (const suite of report?.suites ?? []) visit(suite, `${directory}${suite.file}`, []);
  return found;
}

/** The cases a Playwright invocation would run, by its own --list; "No tests found" is empty. */
export function listPlaywright(root, suite, args = [], env = {}) {
  const config = suite === 'manual' ? MANUAL_CONFIG : PLAYWRIGHT_CONFIG;
  const manual =
    suite === 'manual' ? { HIELO_MANUAL_DIR: join(tmpdir(), 'hielo-manual-list-only') } : {};
  const { status, report } = listed(
    root,
    'playwright',
    ['test', '-c', config, '--list', '--reporter=json', ...RUN_ONCE, ...args],
    { ...manual, ...env },
  );
  const errors = (report.errors ?? []).map((error) => error.message ?? '');
  if (
    errors.some((message) => !/No tests found/.test(message)) ||
    (status !== 0 && errors.length === 0)
  ) {
    throw new DiscoveryError(`playwright list failed: ${errors.join('; ').slice(0, 200)}`);
  }
  return playwrightCases(report, SUITES[suite]);
}

/** The Vitest files an invocation would run, relative to the workspace. */
export function listVitest(root) {
  const { status, report } = listed(root, 'vitest', ['list', '--json', '--filesOnly']);
  if (status !== 0) throw new DiscoveryError(`vitest list failed (${status})`);
  return [...new Set(report.map((entry) => entry.file.slice(root.length)))].sort();
}

/** The Vitest cases these files would run, each as "<file>:<line>:<column>" of its source. */
export function listVitestCases(root, files) {
  const { report } = listed(root, 'vitest', ['list', '--json', '--retry=0', ...files]);
  if (!Array.isArray(report)) throw new DiscoveryError('vitest list returned no cases');
  return report.map(
    (entry) => `${entry.file.slice(root.length)}:${entry.location?.line}:${entry.location?.column}`,
  );
}

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** A Playwright file filter matching exactly this workspace-relative file. */
export const fileFilter = (file) => `(?:^|/)${escape(file)}$`;

/**
 * A Playwright --grep matching exactly these titles of one file in any project. Playwright
 * matches it against "<project> <file in its suite> <describe titles> <title> <tags>".
 */
export function titleGrep(suite, file, titles) {
  return filesTitleGrep(suite, new Map([[file, titles]]));
}

/** A single Playwright --grep matching exact (file, title) pairs across one or more files. */
export function filesTitleGrep(suite, byFile) {
  const parts = [];
  for (const [file, titles] of byFile) {
    const relative = escape(file.slice(SUITES[suite].length));
    const alternatives = titles.map((title) => escape(title.split(' › ').join(' ')));
    parts.push(`${relative} (?:${alternatives.join('|')})`);
  }
  return `^[^ ]* (?:${parts.join('|')})(?: @\\S+)*$`;
}
