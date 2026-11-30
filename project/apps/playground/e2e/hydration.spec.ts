import { expect, test, type Locator, type Page } from '@playwright/test';
import { axeViolations } from './fixtures';

interface ServerRecord {
  rows: Element[];
  sort: Element | null;
  checkbox: Element | null;
  text: string[];
  headers: [string, string | null][];
  checks: [string | null, boolean][];
}

// The fixture page holds markup rendered by svelte/server at build time; the client hydrates it
// without recovery. Hydration must adopt the server's nodes as they are; the server's markup
// must already carry the state a client-only render of the same probe has (header sort, checked
// rows), and the hydrated table must read exactly as that render. The page checkbox is mixed
// only once scripts run: a native checkbox has no server-side mixed state.
test('hydration adopts the server-rendered table and its state, and the table works', async ({
  page,
}) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydrat/i.test(message.text())) {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  await page.goto('/hydration.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  const observed = await page.evaluate(() => {
    const server = (window as unknown as { hieloServer: ServerRecord }).hieloServer;
    const within = (root: string) => ({
      rows: [...document.querySelectorAll(`${root} tbody tr`)],
      headers: [...document.querySelectorAll<HTMLElement>(`${root} thead th`)].map((th) => [
        th.dataset['columnKey'] ?? `#${th.dataset['columnKind']}`,
        th.getAttribute('aria-sort'),
      ]),
      checks: [...document.querySelectorAll<HTMLInputElement>(`${root} input.hielo-selection`)].map(
        (input) => [input.getAttribute('aria-label'), input.checked],
      ),
      mixed: document.querySelector<HTMLInputElement>(`${root} thead input`)?.indeterminate,
    });
    const app = within('#app .probe-flat');
    const reference = within('#client-render .probe-flat');
    // Each row's text and the accessible labels inside it; generated ids differ by instance.
    const texts = (list: Element[]) =>
      JSON.stringify(
        list.map((row) => [
          row.textContent,
          [...row.querySelectorAll('[aria-label]')].map((node) => node.getAttribute('aria-label')),
        ]),
      );
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    return {
      count: server.rows.length,
      rows: server.rows.every((row, at) => row === app.rows[at] && row.isConnected),
      controls: server.sort !== null && server.checkbox !== null,
      sort: server.sort === document.querySelector('#app .probe-flat thead button'),
      checkbox: server.checkbox === document.querySelector('#app .probe-flat thead input'),
      text: same(
        app.rows.map((row) => row.textContent),
        server.text,
      ),
      matchesClient: texts(app.rows) === texts(reference.rows),
      serverHeaders: same(server.headers, reference.headers),
      headers: same(app.headers, reference.headers),
      serverChecks: same(server.checks, reference.checks),
      checks: same(app.checks, reference.checks),
      sorted: reference.headers.filter(([, sort]) => sort !== null),
      mixed: [app.mixed, reference.mixed],
    };
  });
  expect(observed).toEqual({
    count: 3,
    rows: true,
    controls: true,
    sort: true,
    checkbox: true,
    text: true,
    matchesClient: true,
    serverHeaders: true,
    headers: true,
    serverChecks: true,
    checks: true,
    sorted: [['name', 'ascending']],
    mixed: [true, true],
  });
  expect(problems).toEqual([]);
  const flat = page.locator('#app .probe-flat');
  await flat.getByRole('button', { name: /^Size/ }).click();
  await expect(flat.locator('tbody th[scope="row"]').first()).toHaveText('beta.log');
});

// The hierarchical table and the tree start expanded: hydration adopts their nested rows and
// owned groups as the server rendered them, with the client's hierarchy attributes, and both
// still respond to the keyboard.
test('hydration adopts a server-rendered treegrid and tree, which then work', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydrat/i.test(message.text())) {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  await page.goto('/hydration.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  const observed = await page.evaluate(() => {
    const server = (
      window as unknown as { hieloServerHierarchy: { nodes: Element[]; attributes: unknown[] } }
    ).hieloServerHierarchy;
    const selector = 'tbody tr, [role="treeitem"]';
    const app = [...document.querySelectorAll(`#app .probe-hierarchy :is(${selector})`)];
    const reference = [
      ...document.querySelectorAll(`#client-render .probe-hierarchy :is(${selector})`),
    ];
    const attributes = (list: Element[]) =>
      list.map((node) =>
        ['aria-level', 'aria-posinset', 'aria-setsize', 'aria-expanded'].map((name) =>
          node.getAttribute(name),
        ),
      );
    return {
      count: server.nodes.length,
      adopted: server.nodes.every((node, at) => node === app[at] && node.isConnected),
      server: JSON.stringify(server.attributes) === JSON.stringify(attributes(reference)),
      hydrated: JSON.stringify(attributes(app)) === JSON.stringify(attributes(reference)),
    };
  });
  expect(observed).toEqual({ count: 10, adopted: true, server: true, hydrated: true });
  expect(problems).toEqual([]);
  const tree = page.getByRole('tree', { name: 'Hydrated tree' });
  const docs = tree.locator('[role="treeitem"][data-label="docs"]');
  await docs.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(docs).toHaveAttribute('aria-expanded', 'false');
  const grid = page.getByRole('treegrid', { name: 'Hydrated hierarchy' });
  const row = grid.locator('tbody tr[data-row-key="docs"]');
  await row.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(row).toHaveAttribute('aria-expanded', 'false');
});

// A virtualized tree renders its first window and its selected item on the server, the same
// rows the client renders before it measures, so hydration adopts them without recovery; the
// selected item far below is the one tab stop, and the keyboard then reaches the last item.
test('hydration adopts a virtualized tree with its selected item off the first window', async ({
  page,
}) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydrat/i.test(message.text())) {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  await page.goto('/hydration.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  expect(problems).toEqual([]);
  const tree = page.getByRole('tree', { name: 'Hydrated virtual tree' }).first();
  const stops = tree.locator('[role="treeitem"][tabindex="0"]');
  await expect(stops, 'the selected item is not the one tab stop').toHaveCount(1);
  await expect(stops).toHaveAttribute('data-label', 'item-150');
  expect(await tree.locator('[role="treeitem"]').count()).toBeLessThan(30);
  await stops.focus();
  await page.keyboard.press('End');
  await expect
    .poll(() => page.evaluate(() => (document.activeElement as HTMLElement).dataset['label']))
    .toBe('item-200');
});

// An open-ended pager on an unconfirmed page 3 renders the sequential page on the server; with
// its reply held, hydration adopts that node as it is, and the release then numbers the pages.
test('hydration keeps an unconfirmed open-ended page sequential until its reply', async ({
  page,
}) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydrat/i.test(message.text())) {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  await page.goto('/hydration.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  const pager = page.locator('#app .probe-pager');
  expect(
    await page.evaluate(() => {
      const server = (window as unknown as { hieloServerPager: Element | null }).hieloServerPager;
      return [
        server?.textContent?.trim(),
        server === document.querySelector('#app .probe-pager .hielo-pagination__current'),
        server?.isConnected,
      ];
    }),
  ).toEqual(['Page 3', true, true]);
  await expect(pager.locator('.hielo-pagination__page')).toHaveCount(0);
  expect(problems).toEqual([]);
  await page.evaluate(() =>
    (window as unknown as { hieloReleasePager: () => void }).hieloReleasePager(),
  );
  await expect(pager.locator('.hielo-pagination__page')).toHaveText(['1', '2', '3']);
  await expect(pager.getByText('More pages may be available')).toHaveCount(1);
  await expect(pager.locator('[aria-current="page"]')).toHaveText('3');
  // The server's Previous button is the hydrated one, still connected, and it still works.
  const kept = await page.evaluate(() => {
    const server = (window as unknown as { hieloServerStep: Element | null }).hieloServerStep;
    return [
      server?.textContent?.trim(),
      server === document.querySelector('#app .probe-pager .hielo-pagination__step'),
    ];
  });
  expect(kept, 'hydration replaced the server step button').toEqual(['Previous', true]);
  await page.evaluate(() =>
    (window as unknown as { hieloServerStep: HTMLButtonElement }).hieloServerStep.click(),
  );
  await page.evaluate(() =>
    (window as unknown as { hieloReleasePager: () => void }).hieloReleasePager(),
  );
  await expect(pager.locator('[aria-current="page"]'), 'the server step did not act').toHaveText(
    '2',
  );
});

// Formatting reads the provider's locale, or the fixed default, never the browser's; dates are
// shown in UTC. Under another browser locale and a far time zone the server's text, the hydrated
// text and a client-only render must still be the same, except where WebKit's own locale data
// words a date differently from the server's (see the Localization chapter): there the hydrated
// text is WebKit's own client render, never a mixture, and the numbers still match the server's.
test.describe('under another browser locale and time zone', () => {
  test.use({ locale: 'fr-FR', timezoneId: 'Pacific/Kiritimati' });

  test('hydration keeps the server-formatted numbers and dates', async ({ page, browserName }) => {
    const problems: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || /hydrat/i.test(message.text())) {
        problems.push(`${message.type()}: ${message.text()}`);
      }
    });
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    await page.goto('/hydration.html');
    await page.waitForFunction(
      () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
    );
    const observed = await page.evaluate(() => {
      const cells = (root: string) =>
        [...document.querySelectorAll(`${root} .probe-locale tbody :is(th, td)`)].map((cell) =>
          (cell.textContent ?? '').trim(),
        );
      return {
        server: (window as unknown as { hieloServerLocale: string[] }).hieloServerLocale,
        hydrated: cells('#app'),
        client: cells('#client-render'),
      };
    });
    // Node's text, rendered on the server: de-DE, the default en-US, vi-VN (time first), ca-ES.
    const expected = [
      'late.csv',
      '1.234,5',
      '01.01.2026, 23:30',
      'late.csv',
      '1,234.5',
      'Jan 1, 2026, 11:30 PM',
      'late.csv',
      '1.234,5',
      '23:30 1 thg 1, 2026',
      'late.csv',
      '1.234,5',
      '1 de gen. 2026, 23:30',
    ];
    expect(observed.server, 'the server formatted another way').toEqual(expected);
    expect(observed.hydrated, 'hydration left a mixture of server and client text').toEqual(
      observed.client,
    );
    // This browser's own text for the same values: names and numbers must match the server's
    // in every engine, and every date must be this browser's wording of the same UTC moment.
    const locales = ['de-DE', 'en-US', 'vi-VN', 'ca-ES'];
    const own = await page.evaluate((tags) => {
      const moment = new Date(Date.UTC(2026, 0, 1, 23, 30));
      return tags.flatMap((tag) => [
        'late.csv',
        new Intl.NumberFormat(tag, { maximumFractionDigits: 20 }).format(1234.5),
        new Intl.DateTimeFormat(tag, {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'UTC',
        }).format(moment),
      ]);
    }, locales);
    expect(observed.hydrated, "hydration differs from this browser's own formatting").toEqual(own);
    if (browserName !== 'webkit') {
      // Chromium and Firefox share Node's locale data, so their text is the server's exactly.
      expect(observed.hydrated, 'hydration changed the formatted text').toEqual(expected);
    } else {
      // WebKit's locale data words some dates its own way (see the Localization chapter); all
      // else is the server's.
      const notDates = (cells: string[]) => cells.filter((_, index) => index % 3 !== 2);
      expect(notDates(observed.hydrated)).toEqual(notDates(expected));
    }
    expect(problems).toEqual([]);
  });
});

async function stationPicker(page: Page, name: string) {
  await page.goto('/hydration.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  const form = page.locator('#app .probe-multiselect');
  const control = form.getByRole('combobox', { name, exact: true });
  const list = form.locator(`[id="${await control.getAttribute('aria-controls')}"]`);
  return {
    form,
    control,
    list,
    panel: list.locator('..'),
    option: (value: string) => list.locator(`[role="option"][data-value="${value}"]`),
    submitted: (name: string) =>
      form.evaluate((element: HTMLFormElement, key) => new FormData(element).getAll(key), name),
  };
}

async function stationPosition(list: Locator, option: Locator) {
  const [viewport, row] = await Promise.all([list.boundingBox(), option.boundingBox()]);
  if (!viewport || !row) return 'missing';
  if (row.y >= viewport.y + viewport.height) return 'below';
  // The engines round list scroll offsets differently. Allow a pixel at the reveal edge.
  return row.y >= viewport.y - 1 && row.y + row.height <= viewport.y + viewport.height + 1
    ? 'inside'
    : 'clipped';
}

async function expectActiveStation(control: Locator, option: Locator) {
  await expect(option, 'the active station must stay uniquely mounted').toHaveCount(1);
  await expect(control).toHaveAttribute(
    'aria-activedescendant',
    (await option.getAttribute('id'))!,
  );
}

/** Lets the reveal finish adjusting for rows that measure after the first visible frame. */
function settleStationReveal(page: Page): Promise<void> {
  return page.evaluate(async () => {
    for (let frame = 0; frame < 10; frame += 1) {
      await new Promise((next) => requestAnimationFrame(next));
    }
  });
}

test('windowed Multiselect reveals and keeps its active station across scroll and picks', async ({
  page,
  browserName,
}) => {
  const { control, list, panel, option, submitted } = await stationPicker(page, 'Stations');
  const initial = option('south-050');
  const last = option('south-060');
  const earlier = option('north-001');
  await control.focus();
  const pageY = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('ArrowDown');
  await expect(control).toHaveAttribute('aria-expanded', 'true');
  await expect(list).toHaveAttribute('aria-multiselectable', 'true');
  await expectActiveStation(control, initial);
  await expect
    .poll(() => stationPosition(list, initial), {
      message: 'opening must reveal the chosen station',
    })
    .toBe('inside');
  await expect(initial).toHaveAttribute('aria-selected', 'true');
  expect(await submitted('station')).toEqual(['south-050']);
  await expect(control).toBeFocused();

  await expect(last, 'the far nonactive station must be absent before End').toHaveCount(0);
  await page.keyboard.press('End');
  await expectActiveStation(control, last);
  await expect.poll(() => stationPosition(list, last)).toBe('inside');
  await settleStationReveal(page);
  const lastOffset = await list.evaluate((element) => element.scrollTop);
  expect(lastOffset).toBeGreaterThan(0);

  // Move only the list. The last option is still active but well outside the new range.
  await list.evaluate((element) => (element.scrollTop = 0));
  await expect(option('north-001')).toHaveCount(1);
  await expect(initial).toHaveCount(0);
  await expectActiveStation(control, last);
  await expect.poll(() => stationPosition(list, last)).toBe('below');
  expect(await list.evaluate((element) => element.scrollTop)).toBe(0);
  const overscan = option('north-006');
  await expect(overscan, 'the nearby overscan station must be mounted').toHaveCount(1);
  await expect.poll(() => stationPosition(list, overscan)).toBe('below');
  await expect(option('north-035')).toHaveCount(0);
  expect(await list.locator('[role="option"]').count()).toBeLessThan(25);

  await page.keyboard.press('PageDown');
  await expectActiveStation(control, last);
  await expect
    .poll(() => stationPosition(list, last), {
      message: 'clamped PageDown must bring the same station back into view',
    })
    .toBe('inside');
  expect(await list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await panel.evaluate((element) => element.scrollTop)).toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageY);

  // Move to a second choice that is far from the last window and earlier in display order.
  await expect(earlier).toHaveCount(0);
  await page.keyboard.press('Home');
  await expectActiveStation(control, earlier);
  await expect.poll(() => stationPosition(list, earlier)).toBe('inside');
  await page.keyboard.press('Enter');
  await expect(control, 'a multiple pick must keep the popup open').toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(control).toBeFocused();
  await expect(earlier).toHaveAttribute('aria-selected', 'true');
  expect(await submitted('station'), 'native submission must preserve pick order').toEqual([
    'south-050',
    'north-001',
  ]);

  const earlierId = (await earlier.getAttribute('id'))!;
  await page.keyboard.press('Escape');
  await expect(control).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await expect(
    control,
    'reopening must activate the first displayed chosen station',
  ).toHaveAttribute('aria-activedescendant', earlierId);
  await expectActiveStation(control, earlier);
  await expect.poll(() => stationPosition(list, earlier)).toBe('inside');
  await expect(control).toBeFocused();

  // Use the same open-list caveat as choice.spec.ts: Firefox stops under aria-input-field-name.
  if (browserName !== 'firefox') {
    expect(await axeViolations(page), 'comfortable open windowed picker').toEqual([]);
    await page.keyboard.press('Escape');
    await page
      .locator('html')
      .evaluate((element) => element.setAttribute('data-hielo-density', 'compact'));
    await page.keyboard.press('ArrowDown');
    await expectActiveStation(control, earlier);
    await expect.poll(() => stationPosition(list, earlier)).toBe('inside');
    await expect(list).toBeVisible();
    expect(await list.locator('[role="option"]').count()).toBeLessThan(25);
    expect(await axeViolations(page), 'compact open windowed picker').toEqual([]);
  }
});

test('windowed Multiselect filters the full list and retains choices outside the results', async ({
  page,
}) => {
  const { form, control, list, option, submitted } = await stationPicker(page, 'Search stations');
  const last = option('south-060');
  await control.focus();
  await page.keyboard.press('ArrowUp');
  await expectActiveStation(control, last);
  await expect.poll(() => stationPosition(list, last)).toBe('inside');
  await settleStationReveal(page);

  // Keep the old option in the new results so a stale active value would still have an ID.
  await control.fill('South');
  await expect(control, 'editing the filter must clear the old active station').not.toHaveAttribute(
    'aria-activedescendant',
  );
  await list.evaluate((element) => (element.scrollTop = 0));
  await expect(option('south-001')).toHaveCount(1);
  await expect(last).toHaveCount(0);
  await expect(option('north-050')).toHaveCount(0);

  await page.keyboard.press('ArrowUp');
  await expectActiveStation(control, last);
  await expect.poll(() => stationPosition(list, last)).toBe('inside');
  await page.keyboard.press('Enter');
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(control).toHaveAttribute('aria-expanded', 'true');
  await expect(control).toBeFocused();
  await expect(control).toHaveValue('South');
  await expect(form.getByText('North station 050', { exact: true })).toBeVisible();
  expect(await submitted('search-station')).toEqual(['north-050', 'south-060']);

  // The browser owns these editable keys. Check cancellation before any native scrolling.
  for (const key of ['Home', 'End', 'PageUp', 'PageDown']) {
    const leftToBrowser = await control.evaluate(
      (element, key) =>
        element.dispatchEvent(
          new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
        ),
      key,
    );
    expect(leftToBrowser, `the filter input must keep ${key}`).toBe(true);
    await expectActiveStation(control, last);
  }

  await control.fill('No matching station');
  await expect(control).not.toHaveAttribute('aria-activedescendant');
  await expect(list.locator('[role="option"]')).toHaveCount(0);
  await control.fill('North');
  await expect(control).not.toHaveAttribute('aria-activedescendant');
  await page.keyboard.press('ArrowDown');
  await expectActiveStation(control, option('north-001'));
  await expect(last).toHaveCount(0);
  await expect(control).toHaveValue('North');
  expect(await submitted('search-station')).toEqual(['north-050', 'south-060']);
});
