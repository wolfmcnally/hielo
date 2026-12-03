// The product runner's selection mode: each case names the failure it catches. The CLI cases run
// run-tests.mjs against stand-in vitest and playwright executables (RUN_TESTS_BIN_DIR) that print
// the report shapes the real runners write, so no browser starts.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  caseProblems,
  differences,
  parseManifest,
  SelectionMismatch,
  vitestProblems,
} from '../scripts/run-tests.mjs';
import { fileFilter, incomplete, playwrightCases, titleGrep } from '../scripts/test-discovery.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const RUNNER = fileURLToPath(new URL('../scripts/run-tests.mjs', import.meta.url));
const VITEST = 'vitest tests/release.test.mjs';
const E2E = 'e2e apps/playground/e2e/icons.spec.ts';
const MANUAL =
  'manual docs/browser/examples.spec.mjs\ta narrow Button preview steps between its numbered buttons';

function manifest(members, overrides = {}) {
  return JSON.stringify({
    schema: 'agentic.test-selection.v1',
    members,
    count: members.length,
    digest: createHash('sha256').update(members.join('\n')).digest('hex'),
    candidate_id: 'ignored',
    ...overrides,
  });
}

const refuses = (text, detail) => {
  expect(() => parseManifest(text)).toThrow(SelectionMismatch);
  expect(() => parseManifest(text)).toThrow(detail);
};

describe('a selection manifest', () => {
  it('groups members by runner', () => {
    expect(parseManifest(manifest([VITEST, E2E, MANUAL]))).toEqual({
      vitest: ['tests/release.test.mjs'],
      e2e: ['apps/playground/e2e/icons.spec.ts'],
      manual: [
        {
          file: 'docs/browser/examples.spec.mjs',
          title: 'a narrow Button preview steps between its numbered buttons',
        },
      ],
    });
    refuses(manifest([], { count: 1 }), /count 1 for 0/);
  });

  it('refuses another schema (a manifest meant for a different reader)', () => {
    refuses(manifest([VITEST], { schema: 'hielo.test-selection.v1' }), /schema/);
  });

  it('refuses a truncated member list (a cut-off manifest that would run a prefix)', () => {
    const whole = JSON.parse(manifest([VITEST, E2E]));
    refuses(JSON.stringify({ ...whole, members: [VITEST] }), /count 2 for 1/);
    refuses(JSON.stringify({ ...whole, members: [VITEST], count: 1 }), /digest/);
  });

  it('refuses malformed and repeated members', () => {
    refuses(manifest(['vitest']), /malformed/);
    refuses(manifest(['manual docs/browser/examples.spec.mjs']), /malformed/);
    refuses(manifest(['e2e tests/release.test.mjs']), /malformed/);
    refuses(manifest(['vitest a.test.mjs\textra']), /malformed/);
    refuses(manifest([VITEST, VITEST]), /duplicate/);
    refuses('{"schema"', /not JSON/);
  });
});

describe('what the runners report', () => {
  const report = {
    suites: [
      {
        file: 'examples.spec.mjs',
        specs: [
          {
            title: 'plain HTTP copies and pastes the exact source for each selected variant',
            tests: [
              { projectName: 'chromium', results: [{ status: 'passed' }] },
              { projectName: 'firefox', results: [{ status: 'skipped' }] },
            ],
          },
        ],
        suites: [
          {
            title: 'at 320 px',
            specs: [
              {
                title: 'inner',
                tests: [
                  { projectName: 'chromium', results: [] },
                  { projectName: 'webkit', results: [{ status: 'failed' }, { status: 'passed' }] },
                  { projectName: 'firefox', results: [{ status: 'skipped' }] },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
  const skips = [
    {
      file: 'docs/browser/examples.spec.mjs',
      title: 'plain HTTP copies and pastes the exact source for each selected variant',
      projects: ['firefox'],
    },
  ];

  it('name every case with its describe path and project', () => {
    expect(playwrightCases(report, 'docs/browser/').map((c) => `${c.title}|${c.project}`)).toEqual([
      'plain HTTP copies and pastes the exact source for each selected variant|chromium',
      'plain HTTP copies and pastes the exact source for each selected variant|firefox',
      'at 320 px › inner|chromium',
      'at 320 px › inner|webkit',
      'at 320 px › inner|firefox',
    ]);
  });

  it('flag a case with no result, a retry and an undeclared skip, beside a declared one', () => {
    expect(caseProblems(playwrightCases(report, 'docs/browser/'), skips)).toEqual([
      'no result: docs/browser/examples.spec.mjs\tat 320 px › inner\tchromium',
      'retried: docs/browser/examples.spec.mjs\tat 320 px › inner\twebkit',
      'skipped: docs/browser/examples.spec.mjs\tat 320 px › inner\tfirefox',
    ]);
  });

  it('flag a Vitest case that is missing, extra, skipped or todo, by source location', () => {
    const at = (line, status, fullName = `case ${line}`) => ({
      status,
      fullName,
      location: { line, column: 3 },
    });
    const vitest = {
      testResults: [
        {
          name: `${ROOT}tests/a.test.mjs`,
          assertionResults: [at(1, 'passed'), at(2, 'skipped'), at(3, 'todo'), at(9, 'passed')],
        },
      ],
    };
    const expected = [
      'tests/a.test.mjs:1:3',
      'tests/a.test.mjs:2:3',
      'tests/a.test.mjs:3:3',
      'tests/a.test.mjs:4:3',
    ];
    expect(vitestProblems(vitest, expected)).toEqual([
      'not run: tests/a.test.mjs:4:3',
      'not requested: tests/a.test.mjs:9:3',
      'skipped: tests/a.test.mjs › case 2',
      'todo: tests/a.test.mjs › case 3',
    ]);
  });

  it('flag an interrupted or otherwise unfinished Playwright result', () => {
    const cases = [
      { file: 'f', title: 't', project: 'chromium', results: ['interrupted'] },
      { file: 'f', title: 't', project: 'webkit', results: ['timedOut'] },
    ];
    expect(caseProblems(cases, [])).toEqual(['interrupted: f\tt\tchromium']);
  });

  it('differ from a request in both directions', () => {
    expect(differences([VITEST, E2E], [E2E, MANUAL])).toEqual([
      `not run: ${VITEST}`,
      `not requested: ${MANUAL}`,
    ]);
  });

  it('call 124, 128 and above, and a signal incomplete', () => {
    const statuses = [124, 128, 130, 1, 0].map((status) => incomplete({ status }));
    expect(statuses).toEqual([true, true, true, false, false]);
    expect(incomplete({ status: null, signal: 'SIGTERM' })).toBe(true);
  });
});

it('the exact filters match one file and one title path from the start (a neighbour that also matches)', () => {
  const file = new RegExp(fileFilter('apps/playground/e2e/tree.spec.ts'));
  expect(file.test('/x/apps/playground/e2e/tree.spec.ts')).toBe(true);
  expect(file.test('/x/apps/playground/e2e/tree.spec.tsx')).toBe(false);
  expect(file.test('/x/apps/playground/e2e/subtree.spec.ts')).toBe(false);
  const titles = ['check title', 'at 320 px › a (b)'];
  const grep = new RegExp(titleGrep('manual', 'docs/browser/x.spec.mjs', titles));
  expect(grep.test('chromium x.spec.mjs check title')).toBe(true);
  expect(grep.test('webkit x.spec.mjs at 320 px a (b) @tag')).toBe(true);
  expect(grep.test('chromium x.spec.mjs suite check title')).toBe(false);
  expect(grep.test('chromium x.spec.mjs check title too')).toBe(false);
});

describe('the command line, against stand-in runners', () => {
  let bin;
  beforeAll(() => {
    bin = mkdtempSync(join(tmpdir(), 'hielo-runners-'));
    const runner = `#!/usr/bin/env node
const { appendFileSync, writeFileSync } = require('node:fs');
const name = require('node:path').basename(process.argv[1]);
const args = process.argv.slice(2);
const env = process.env;
const list = args.includes('--list') || args[0] === 'list';
appendFileSync(env.FAKE_LOG, name + (list ? ' list' : ' run') + '\\n');
if (name === 'vitest') {
  const files = JSON.parse(env.FAKE_VITEST_FILES);
  if (list) {
    const wanted = args.filter((a) => !a.startsWith('-') && a !== 'list');
    const chosen = wanted.length ? files.filter((f) => wanted.some((w) => f.includes(w))) : files;
    // --filesOnly lists files; otherwise one entry per case, with its source location.
    const lines = args.includes('--filesOnly') ? [1] : [1, 2];
    const entries = chosen.flatMap((f) => lines.map((line) => ({ file: env.FAKE_ROOT + f, location: { line, column: 3 } })));
    process.stdout.write(JSON.stringify(entries));
    process.exit(0);
  }
  const output = args.find((a) => a.startsWith('--outputFile.json='));
  if (output) writeFileSync(output.split('=')[1], env.FAKE_VITEST_REPORT);
  process.exit(Number(env.FAKE_VITEST_EXIT));
}
if (list) {
  if (env.FAKE_PW_LIST_EXIT) {
    process.stdout.write('{"suites": [');
    process.exit(Number(env.FAKE_PW_LIST_EXIT));
  }
  const filtered = args.some((a) => a.startsWith('(?:'));
  process.stdout.write(filtered && env.FAKE_PW_LIST_FILTERED ? env.FAKE_PW_LIST_FILTERED : env.FAKE_PW_LIST);
  process.exit(0);
}
if (env.PLAYWRIGHT_JSON_OUTPUT_FILE) writeFileSync(env.PLAYWRIGHT_JSON_OUTPUT_FILE, env.FAKE_PW_REPORT);
process.exit(Number(env.FAKE_PW_EXIT));
`;
    for (const name of ['vitest', 'playwright']) {
      writeFileSync(join(bin, name), runner);
      chmodSync(join(bin, name), 0o755);
    }
  });
  afterAll(() => rmSync(bin, { recursive: true, force: true }));

  const vitestFile = 'tests/release.test.mjs';
  const spec = 'icons.spec.ts';
  const vitestReport = (status, lines = [1, 2]) =>
    JSON.stringify({
      testResults: [
        {
          name: `${ROOT}${vitestFile}`,
          assertionResults: lines.map((line) => ({
            status,
            fullName: `a${line}`,
            location: { line, column: 3 },
          })),
        },
      ],
    });
  const pw = (cases) =>
    JSON.stringify({
      suites: [
        {
          file: spec,
          specs: [
            {
              title: 'one',
              tests: cases.map(([projectName, ...statuses]) => ({
                projectName,
                results: statuses.map((status) => ({ status })),
              })),
            },
          ],
        },
      ],
    });
  const both = [`vitest ${vitestFile}`, `e2e apps/playground/e2e/${spec}`];

  function cli(members, env) {
    const path = join(bin, 'manifest.json');
    const log = join(bin, `log-${Math.random()}`);
    writeFileSync(path, manifest(members));
    writeFileSync(log, '');
    const result = spawnSync(process.execPath, [RUNNER, '--selection', path], {
      encoding: 'utf8',
      env: {
        ...process.env,
        RUN_TESTS_BIN_DIR: bin,
        FAKE_LOG: log,
        FAKE_ROOT: ROOT,
        FAKE_VITEST_FILES: JSON.stringify([vitestFile]),
        FAKE_VITEST_REPORT: vitestReport('passed'),
        FAKE_VITEST_EXIT: '0',
        FAKE_PW_LIST: pw([['chromium'], ['firefox']]),
        FAKE_PW_REPORT: pw([
          ['chromium', 'passed'],
          ['firefox', 'passed'],
        ]),
        FAKE_PW_EXIT: '0',
        ...env,
      },
    });
    const ran = readFileSync(log, 'utf8')
      .split('\n')
      .filter((line) => line.endsWith(' run'));
    return { status: result.status, stderr: result.stderr, ran };
  }

  it('refuses a whole run without the built manual (a gate that silently drops the manual)', () => {
    const log = join(bin, `log-${Math.random()}`);
    writeFileSync(log, '');
    const env = { ...process.env, RUN_TESTS_BIN_DIR: bin, FAKE_LOG: log };
    delete env.HIELO_MANUAL_DIR;
    const result = spawnSync(process.execPath, [RUNNER], {
      encoding: 'utf8',
      env: { ...env, FAKE_VITEST_FILES: '[]', FAKE_VITEST_EXIT: '0', FAKE_PW_EXIT: '0' },
    });
    const ran = readFileSync(log, 'utf8').split('\n').filter(Boolean);
    expect(ran, 'both earlier lanes ran').toEqual(['vitest run', 'playwright run']);
    expect(result.stderr).toMatch(/MANUAL LANE NOT RUN/);
    expect(result.status, 'a whole run without the manual must fail').toBe(1);
  });

  it('runs a verified selection and reports it', () => {
    const result = cli(both, {});
    expect(result.stderr).not.toMatch(/MISMATCH/);
    expect([result.status, result.ran]).toEqual([0, ['vitest run', 'playwright run']]);
  });

  it('keeps a timeout with an unreadable report incomplete (a timeout that reads as a failure)', () => {
    expect(cli(both, { FAKE_PW_EXIT: '124', FAKE_PW_REPORT: '{"suites": [' }).status).toBe(124);
  });

  it('puts an interruption ahead of an earlier failure (an interrupted gate that reads as red)', () => {
    const env = {
      FAKE_VITEST_EXIT: '1',
      FAKE_VITEST_REPORT: vitestReport('failed'),
      FAKE_PW_EXIT: '130',
    };
    expect(cli(both, env).status).toBe(130);
  });

  it('refuses an undeclared skip in a passing run (a lost browser that reads as green)', () => {
    const report = pw([
      ['chromium', 'passed'],
      ['firefox', 'skipped'],
    ]);
    const result = cli(both, { FAKE_PW_REPORT: report });
    expect(result.status).toBe(1);
    expect(result.stderr).toMatch(
      /MISMATCH skipped: apps\/playground\/e2e\/icons\.spec\.ts\tone\tfirefox/,
    );
  });

  it('refuses a retried case and a case with no result', () => {
    const retried = cli(both, {
      FAKE_PW_REPORT: pw([
        ['chromium', 'failed', 'passed'],
        ['firefox', 'passed'],
      ]),
    });
    expect(retried.stderr).toMatch(/MISMATCH retried:/);
    const missing = cli(both, { FAKE_PW_REPORT: pw([['chromium', 'passed'], ['firefox']]) });
    expect(missing.stderr).toMatch(/MISMATCH no result:/);
    expect([retried.status, missing.status]).toEqual([1, 1]);
  });

  it('refuses a skipped Vitest test (a filtered file that reads as green)', () => {
    const result = cli(both, { FAKE_VITEST_REPORT: vitestReport('skipped') });
    expect(result.stderr).toMatch(/MISMATCH skipped: tests\/release\.test\.mjs/);
    expect(result.status).toBe(1);
  });

  it('refuses before any lane runs when a member is not discovered (a mixed valid and missing list)', () => {
    const result = cli([...both, 'e2e apps/playground/e2e/gone.spec.ts'], {});
    expect(result.stderr).toMatch(
      /MISMATCH not discovered: e2e apps\/playground\/e2e\/gone\.spec\.ts/,
    );
    expect([result.status, result.ran]).toEqual([1, []]);
  });

  it('refuses before any lane runs when a filter lists more than was asked (an ambiguous filter)', () => {
    const result = cli(both, {
      FAKE_PW_LIST_FILTERED: pw([['chromium'], ['firefox'], ['webkit']]),
    });
    expect(result.stderr).toMatch(/MISMATCH filter not requested: .*\twebkit/);
    expect([result.status, result.ran]).toEqual([1, []]);
  });

  it('refuses a Vitest report that omits a listed case (a dropped row that reads as green)', () => {
    const result = cli(both, { FAKE_VITEST_REPORT: vitestReport('passed', [1]) });
    expect(result.stderr).toMatch(/MISMATCH not run: tests\/release\.test\.mjs:2:3/);
    expect(result.status).toBe(1);
  });

  it('refuses a listing with two cases under one identity (an ambiguous key)', () => {
    const result = cli(both, {
      FAKE_PW_LIST_FILTERED: pw([['chromium'], ['chromium'], ['firefox']]),
    });
    expect(result.stderr).toMatch(/MISMATCH ambiguous e2e identity:/);
    expect([result.status, result.ran]).toEqual([1, []]);
  });

  it('keeps an interrupted case incomplete though the child exited 0', () => {
    const report = pw([
      ['chromium', 'passed'],
      ['firefox', 'interrupted'],
    ]);
    expect(cli(both, { FAKE_PW_REPORT: report }).status).toBe(130);
  });

  it('keeps an interrupted listing incomplete ahead of any refusal (a timeout read as a mismatch)', () => {
    const result = cli(both, { FAKE_PW_LIST_EXIT: '124' });
    expect([result.status, result.ran]).toEqual([124, []]);
  });

  it('coalesces manual specs into one Playwright invocation and skips Vitest listing when unused', () => {
    const manualReport = JSON.stringify({
      suites: [
        {
          file: 'examples.spec.mjs',
          specs: [
            {
              title: 'first',
              tests: [{ projectName: 'chromium', results: [{ status: 'passed' }] }],
            },
          ],
        },
        {
          file: 'component-graph.spec.mjs',
          specs: [
            {
              title: 'second',
              tests: [{ projectName: 'chromium', results: [{ status: 'passed' }] }],
            },
          ],
        },
      ],
    });
    const result = cli(
      [
        'manual docs/browser/examples.spec.mjs\tfirst',
        'manual docs/browser/component-graph.spec.mjs\tsecond',
      ],
      {
        HIELO_MANUAL_DIR: bin,
        FAKE_PW_LIST: manualReport,
        FAKE_PW_REPORT: manualReport,
      },
    );
    expect(result.stderr).not.toMatch(/MISMATCH/);
    expect([result.status, result.ran]).toEqual([0, ['playwright run']]);
  });
});
