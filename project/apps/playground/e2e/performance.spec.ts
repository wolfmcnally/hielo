import { readFileSync, writeFileSync } from 'node:fs';
import { cpus, release } from 'node:os';
import { fileURLToPath } from 'node:url';

import { expect, test, type Page } from '@playwright/test';

import { openScale } from './fixtures';

// Measured regression budgets (brief section 16). Exact budgets are deterministic and gate in
// every run, in every engine. Timings are medians of five fresh, verified actions, timed in the
// page from the input event (or navigation start) to the verified result after a paint; they
// gate only in the dedicated serial run (HIELO_PERF_GATE=1, one worker), in its Chromium
// project, on the machine profile they were recorded on, which must exist; they are printed
// otherwise, and in the other engines. HIELO_PERF_RECORD=1 in that serial run rewrites the
// profile's timings, only when every metric was measured and every test passed. See the
// "Performance Budgets" chapter.

interface Timing {
  medianMs: number;
  ceilingMs: number;
}
interface Budgets {
  exact: Record<string, number>;
  profiles: Record<string, { timings: Record<string, Timing> }>;
}

const FILE = fileURLToPath(new URL('./perf-budgets.json', import.meta.url));
const budgets = JSON.parse(readFileSync(FILE, 'utf8')) as Budgets;
const SAMPLES = 5;
const MARGIN = 2.5;
// The serial run's flags apply to the Chromium project only; normal runs execute one pass to
// prove every deterministic DOM-window bound without 5x unasserted benchmark loops.
const gateAsked = process.env['HIELO_PERF_GATE'] === '1';
const recordAsked = process.env['HIELO_PERF_RECORD'] === '1';
const printAsked = process.env['HIELO_PERF_PRINT'] === '1';
let gate = false;
let record = false;
let sampleCount = 1;

// Every timing this suite measures: gating and recording need all of them.
const METRICS = [
  'initialRenderFlat100k',
  'ctrlEndFlat100k',
  'arrowDownFlat100k',
  'sortFlat100k',
  'filterFlat100k',
  'expandAllDeepTree',
  'firstPageRemoteTree',
];

test.describe.configure({ mode: 'serial', timeout: 180_000 });

let profile = '';
let failed = false;
test.beforeAll(async ({ browser, browserName }, info) => {
  profile = `${cpus()[0]?.model ?? 'unknown cpu'} | ${process.platform} ${release()} | ${browserName} ${browser.version()}`;
  gate = gateAsked && info.project.name === 'chromium';
  record = recordAsked && info.project.name === 'chromium';
  sampleCount = gate || record || printAsked ? SAMPLES : 1;
  if ((gate || record) && info.config.workers !== 1) {
    throw new Error('timing gates and recording need the serial run: pass --workers=1');
  }
  const known = Object.keys(budgets.profiles[profile]?.timings ?? {}).sort();
  if (gate && !record && known.length === 0) {
    throw new Error(`no timing budgets are recorded for this profile: ${profile}`);
  }
  if (gate && !record && known.join() !== [...METRICS].sort().join()) {
    throw new Error(`this profile's budgets do not cover exactly this suite's metrics: ${known}`);
  }
  if (gate) {
    console.log(`perf profile: ${profile}`);
  }
});
// Playwright requires an object pattern for the fixtures, even when none is used.
// eslint-disable-next-line no-empty-pattern
test.afterEach(({}, info) => {
  if (info.status !== info.expectedStatus) {
    failed = true;
  }
});

const measured: Record<string, number> = {};
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
}

/** Checks a timing against this profile's ceiling, or reports it. */
function judge(metric: string, samples: number[]): void {
  const value = median(samples);
  measured[metric] = value;
  const known = budgets.profiles[profile]?.timings[metric];
  console.log(
    `perf ${metric}: median ${value.toFixed(1)} ms${known ? `, ceiling ${known.ceilingMs} ms` : ''}`,
  );
  if (gate && !record && known !== undefined) {
    expect(value, `${metric} median over its ceiling`).toBeLessThanOrEqual(known.ceilingMs);
  }
}

test.afterAll(() => {
  if (!record) {
    return;
  }
  const missing = METRICS.filter((metric) => measured[metric] === undefined);
  if (failed || missing.length > 0) {
    throw new Error(
      `not recording a partial profile: ${failed ? 'a test failed' : `missing ${missing.join(', ')}`}`,
    );
  }
  const timings: Record<string, Timing> = {};
  for (const metric of METRICS) {
    const value = measured[metric]!;
    timings[metric] = {
      medianMs: Math.round(value * 10) / 10,
      ceilingMs: Math.ceil(value * MARGIN),
    };
  }
  budgets.profiles[profile] = { timings };
  writeFileSync(FILE, `${JSON.stringify(budgets, null, 2)}\n`);
});

// What a timed action must produce before the clock stops.
type Done =
  | { readonly kind: 'focused-row'; readonly rowIndex: string }
  | {
      readonly kind: 'sorted';
      readonly direction: 'ascending' | 'descending';
      readonly not: string;
    }
  | { readonly kind: 'only-row'; readonly includes: string }
  | { readonly kind: 'text'; readonly selector: string; readonly includes: string };

// Times one action in the page: from its input event to the first paint after `done` holds.
async function timed(page: Page, act: () => Promise<void>, done: Done): Promise<number> {
  await page.evaluate(() => {
    const state = window as unknown as { hieloStart?: number | undefined };
    state.hieloStart = undefined;
    const mark = () => (state.hieloStart ??= performance.now());
    for (const type of ['keydown', 'pointerdown', 'input']) {
      window.addEventListener(type, mark, { capture: true, once: true });
    }
  });
  const waiting = page.evaluate(
    (done: Done) =>
      new Promise<number>((resolve) => {
        const state = window as unknown as { hieloStart?: number | undefined };
        const met = () => {
          const active = document.activeElement as HTMLElement | null;
          switch (done.kind) {
            case 'focused-row':
              return active?.closest('tr')?.getAttribute('aria-rowindex') === done.rowIndex;
            case 'sorted': {
              // A fresh sort: the header states the direction and the first rows follow it.
              const header = [...document.querySelectorAll('thead th')].find((cell) =>
                cell.textContent?.includes('Name'),
              );
              const names = [...document.querySelectorAll('tbody tr[data-row-key] th')]
                .slice(0, 3)
                .map((cell) => cell.textContent?.trim() ?? '');
              const key =
                document.querySelector<HTMLElement>('tbody tr[data-row-key]')?.dataset['rowKey'];
              const ordered = names.every(
                (name, at) =>
                  at === 0 ||
                  (done.direction === 'ascending'
                    ? names[at - 1]!.localeCompare(name) <= 0
                    : names[at - 1]!.localeCompare(name) >= 0),
              );
              return (
                header?.getAttribute('aria-sort') === done.direction &&
                key !== done.not &&
                names.length === 3 &&
                ordered
              );
            }
            case 'only-row': {
              const rows = document.querySelectorAll('tbody tr[data-row-key]');
              return rows.length === 1 && rows[0]!.textContent?.includes(done.includes) === true;
            }
            case 'text':
              return document.querySelector(done.selector)?.textContent?.includes(done.includes);
          }
        };
        const tick = () => {
          if (state.hieloStart !== undefined && met()) {
            requestAnimationFrame(() => resolve(performance.now() - state.hieloStart!));
          } else {
            requestAnimationFrame(tick);
          }
        };
        tick();
      }),
    done,
  );
  await act();
  return waiting;
}

// From navigation start to the page's first paint of its rows (its `hielo-scale-ready` mark).
async function bootTime(page: Page, url: string): Promise<number> {
  await page.goto('/');
  await page.goto(url);
  await page.waitForFunction(() => performance.getEntriesByName('hielo-scale-ready').length > 0);
  return page.evaluate(() => performance.getEntriesByName('hielo-scale-ready')[0]!.startTime);
}

const treeNodes = (page: Page) =>
  page.getByRole('tree').evaluate((tree) => tree.querySelectorAll('*').length);

// Chromium's non-standard heap size, printed and never gated.
async function reportMemory(page: Page, what: string): Promise<void> {
  const used = await page.evaluate(
    () =>
      (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize,
  );
  if (used !== undefined) {
    console.log(`perf memory ${what}: ${(used / 1024 / 1024).toFixed(1)} MB`);
  }
}

const firstRowKey = (page: Page) =>
  page.locator('tbody tr[data-row-key]').first().getAttribute('data-row-key');
const renderedBodyRows = (page: Page) =>
  page.locator('tbody > tr:not([data-hielo-spacer])').count();

test('the 100,000-row table renders a bounded window and stays within its timings', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const initial: number[] = [];
  for (let sample = 0; sample < sampleCount; sample += 1) {
    initial.push(await bootTime(page, '/#/scale/flat/table'));
  }
  judge('initialRenderFlat100k', initial);
  await openScale(page, { fixture: 'flat', view: 'table' });

  expect(
    await renderedBodyRows(page),
    'the window rendered more rows than its bound',
  ).toBeLessThanOrEqual(budgets.exact['flatRenderedRows']!);
  const nodes = await page
    .locator('.hielo-table__region')
    .evaluate((region) => region.querySelectorAll('*').length);
  expect(nodes).toBeLessThanOrEqual(budgets.exact['flatRegionNodes']!);

  const header = page.locator('tbody tr[data-row-key] th').first();
  const toEnd: number[] = [];
  const down: number[] = [];
  for (let sample = 0; sample < sampleCount; sample += 1) {
    await header.click();
    toEnd.push(
      await timed(page, () => page.keyboard.press('Control+End'), {
        kind: 'focused-row',
        rowIndex: '100001',
      }),
    );
    await page.keyboard.press('Control+Home');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowLeft');
    down.push(
      await timed(page, () => page.keyboard.press('ArrowDown'), {
        kind: 'focused-row',
        rowIndex: '3',
      }),
    );
  }
  judge('ctrlEndFlat100k', toEnd);
  judge('arrowDownFlat100k', down);

  const sort: number[] = [];
  const nameHeader = page.locator('thead th').filter({ hasText: 'Name' });
  for (let sample = 0; sample < sampleCount; sample += 1) {
    const before = (await firstRowKey(page)) ?? '';
    const direction =
      (await nameHeader.getAttribute('aria-sort')) === 'ascending' ? 'descending' : 'ascending';
    sort.push(
      await timed(page, () => page.getByRole('button', { name: /^Name/ }).click(), {
        kind: 'sorted',
        direction,
        not: before,
      }),
    );
  }
  judge('sortFlat100k', sort);

  const filter: number[] = [];
  const search = page.getByRole('searchbox', { name: 'Search Objects' });
  for (let sample = 0; sample < sampleCount; sample += 1) {
    await search.fill('');
    await expect(page.locator('tbody tr[data-row-key]').nth(1)).toBeVisible();
    // An exact object number, past the zero-padded first thousand: one match.
    const target = `-${10_000 + sample * 1111}.`;
    filter.push(
      await timed(page, () => search.fill(target), { kind: 'only-row', includes: target }),
    );
  }
  judge('filterFlat100k', filter);
  await reportMemory(page, '100,000-row table');
});

test('the deep tree expands within its limit, renders a bounded window, and stays within its timings', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openScale(page, { fixture: 'deep', view: 'tree' });
  const expand: number[] = [];
  const result = page.getByTestId('expand-result');
  for (let sample = 0; sample < sampleCount; sample += 1) {
    // Collapse all clears the last result, so only this step's result can stop the clock.
    await page.getByRole('button', { name: 'Collapse all' }).click();
    await expect(page.getByRole('treeitem')).toHaveCount(1);
    await expect(result).toHaveText('');
    expand.push(
      await timed(page, () => page.getByRole('button', { name: 'Expand all' }).click(), {
        kind: 'text',
        selector: '[data-testid="expand-result"]',
        includes: 'stopped',
      }),
    );
  }
  judge('expandAllDeepTree', expand);
  expect(await page.getByRole('treeitem').count()).toBeLessThanOrEqual(
    budgets.exact['deepTreeRenderedItems']!,
  );
  expect(await treeNodes(page)).toBeLessThanOrEqual(budgets.exact['deepTreeNodes']!);
  await reportMemory(page, 'deep tree expanded');
});

test('the wide tree, opened and at its end, renders a bounded window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openScale(page, { fixture: 'wide', view: 'tree' });
  const wide = page.getByRole('treeitem', { name: 'wide', exact: true });
  await wide.focus();
  await page.keyboard.press('ArrowRight');
  await expect(wide).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('End');
  await expect(page.locator('[role="treeitem"][data-label="item-10000"]')).toBeFocused();
  expect(await page.getByRole('treeitem').count()).toBeLessThanOrEqual(
    budgets.exact['wideTreeRenderedItems']!,
  );
  expect(await treeNodes(page)).toBeLessThanOrEqual(budgets.exact['wideTreeNodes']!);
});

test('the remote tree shows its first page within its timing', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const first: number[] = [];
  for (let sample = 0; sample < sampleCount; sample += 1) {
    await page.goto('/');
    await page.goto('/#/scale/remote/tree');
    // From navigation start to the first page's items painted, latency included.
    first.push(
      await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const tick = () => {
              if (document.querySelector('[role="treeitem"]') !== null) {
                requestAnimationFrame(() => resolve(performance.now()));
              } else {
                requestAnimationFrame(tick);
              }
            };
            tick();
          }),
      ),
    );
  }
  judge('firstPageRemoteTree', first);
  expect(await page.getByRole('treeitem').count()).toBeLessThanOrEqual(
    budgets.exact['remoteTreeRenderedItems']!,
  );
});
