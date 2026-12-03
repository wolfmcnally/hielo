import { expect, test, type Page } from '@playwright/test';
import { addFilter, filterInput, openTable, rowNames } from './fixtures';

const pages = (page: Page, name = 'Objects pages') => page.getByRole('navigation', { name });
const search = (page: Page, name = 'Search Objects') => page.getByRole('searchbox', { name });

test('local search filters at once and shows its match count', async ({ page }) => {
  await openTable(page);
  await search(page).fill('invoice');
  await expect(page.locator('.hielo-text-filter__count')).toHaveText('20 matches');
  expect((await rowNames(page)).every((name) => name.startsWith('invoice'))).toBe(true);
});

test('ResourceTable can hide built-in text search while keeping the collection controls', async ({
  page,
}) => {
  await openTable(page);
  await expect(search(page)).toBeVisible();

  await page.goto('/?hide-search#/table');
  await expect(page.getByRole('rowheader', { name: 'report-001.csv' })).toBeVisible();
  await expect(search(page)).toHaveCount(0);
  expect((await rowNames(page)).every((name) => name.startsWith('report'))).toBe(true);
  await expect(filterInput(page, 'Filter Objects')).toBeVisible();

  const all = page.getByRole('checkbox', { name: 'Select all on this page' });
  await all.check();
  await expect(page.getByRole('checkbox', { name: 'Select report-001.csv' })).toBeChecked();
  await page.getByRole('button', { name: 'Preferences' }).click();
  const preferences = page.getByRole('dialog', { name: 'Preferences' });
  await expect(preferences).toBeVisible();
  await preferences.press('Escape');
  await expect(preferences).toBeHidden();

  const secondPage = pages(page).getByRole('button', { name: 'Page 2', exact: true });
  await secondPage.click();
  await expect(secondPage).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('rowheader', { name: 'report-001.csv' })).toHaveCount(0);
  await addFilter(page, 'Size in bytes < 1000');
  await expect.poll(() => rowNames(page)).toEqual(['report-001.csv']);
});

test('tokens add, remove and clear, and a size token compares numbers', async ({ page }) => {
  await openTable(page);
  await addFilter(page, 'Size in bytes < 1000');
  await expect(page.getByRole('list', { name: 'Filters' })).toContainText(
    'Size in bytes less than 1,000',
  );
  expect(await rowNames(page)).toEqual(['report-001.csv']);
  await page.getByRole('button', { name: 'Remove filter Size in bytes less than 1,000' }).click();
  await expect(page.getByRole('list', { name: 'Filters' })).toHaveCount(0);
  await search(page).fill('report');
  await page.getByRole('button', { name: 'Clear filters' }).first().click();
  await expect(search(page)).toHaveValue('');
});

test('the local table jumps to a page hidden by the page number gap', async ({ page }) => {
  await openTable(page);
  await expect(pages(page)).toHaveText(/Previous\s*1\s*2\s*3\s*4\s*5\s*6\s*Next/);
  await pages(page).getByRole('button', { name: 'Page 3', exact: true }).click();
  await expect(pages(page).getByRole('button', { name: 'Page 3', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.getByRole('button', { name: 'Preferences' }).click();
  await page
    .getByRole('dialog', { name: 'Preferences' })
    .getByRole('radio', { name: '10 resources' })
    .check();
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(pages(page).getByRole('button', { name: 'Page 1', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(pages(page)).toHaveText(/1\s*2\s*3\s*4\s*5\s*…\s*12/);
  const nav = pages(page);
  await expect(nav.getByRole('button', { name: 'Page 9', exact: true })).toHaveCount(0);
  const jump = nav.getByRole('textbox', { name: 'Page number', exact: true });
  await expect(jump).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Show page jump', exact: true }).check();
  await expect(jump).toHaveValue('1');
  await expect(nav.getByRole('button', { name: 'Go to page', exact: true })).toBeVisible();
  await jump.fill('9');
  await jump.press('Enter');
  await expect(nav.locator('[aria-current="page"]')).toHaveText('9');
  const targetRows = [
    'events-081.csv',
    'snapshot-082.json',
    'thumbnail-083.log',
    'invoice-084.parquet',
    'report-085.png',
    'export-086.csv',
    'events-087.json',
    'snapshot-088.log',
    'thumbnail-089.parquet',
    'invoice-090.png',
  ];
  await expect.poll(() => rowNames(page)).toEqual(targetRows);
  await expect(jump).toBeFocused();

  await jump.fill('13');
  await jump.press('Enter');
  await expect(jump).toHaveAttribute('aria-invalid', 'true');
  await expect(nav.getByText('Enter a page number in the available range')).toBeVisible();
  await expect(nav.locator('[aria-current="page"]')).toHaveText('9');
  expect(await rowNames(page)).toEqual(targetRows);
});

test.describe('remote', () => {
  test('the search waits for a pause, and Clear filters cancels a pending one', async ({
    page,
  }) => {
    await openTable(page, 'remote');
    await page.getByRole('button', { name: 'Custom filter' }).click();
    const token = page.getByRole('list', { name: 'Filters' });
    await expect(token).toHaveText(/Custom filter/);
    const input = search(page, 'Search Remote objects');
    await input.fill('report');
    await expect(page.locator('.hielo-text-filter__count')).toHaveText('8 matches');
    await expect(token).toHaveText(/Custom filter/);

    await input.fill('snap');
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await page.waitForTimeout(700);
    await expect(input).toHaveValue('');
    expect((await rowNames(page))[0]).toBe('report-001.csv');
  });

  test('a custom filter shows one token and makes adding unavailable', async ({ page }) => {
    await openTable(page, 'remote');
    await page.getByRole('button', { name: 'Custom filter' }).click();
    await expect(page.getByRole('list', { name: 'Filters' })).toHaveText(/Custom filter/);
    const input = filterInput(page);
    await expect(input, 'adding stayed available').toHaveAttribute('aria-disabled', 'true');
    await expect(input).toHaveAccessibleDescription('Remove the custom filter to add filters');
    await input.focus();
    await page.keyboard.type('Type');
    await expect(input, 'the input still takes typing').toHaveValue('');
    await page.getByRole('button', { name: 'Remove filter Custom filter' }).click();
    await expect(input).not.toHaveAttribute('aria-disabled', 'true');
  });

  test('cursor pages go back and forward with a known total shown only as text', async ({
    page,
  }) => {
    await openTable(page, 'remote');
    await page.getByRole('radio', { name: 'Cursor pages' }).check();
    const nav = pages(page, 'Remote objects pages');
    await expect(nav).toHaveText(/Previous\s*Page 1\s*Next/);
    await expect(page.locator('.hielo-table__count')).toHaveText('120 resources');
    await nav.getByRole('button', { name: 'Next' }).click();
    await expect(nav).toContainText('Page 2');
    await search(page, 'Search Remote objects').fill('report');
    await expect(nav).toContainText('Page 1');
    await expect.poll(() => rowNames(page)).toContain('report-001.csv');
  });

  test('numbered pages follow the matching count', async ({ page }) => {
    await openTable(page, 'remote');
    const nav = pages(page, 'Remote objects pages');
    await expect(nav.getByRole('button', { name: 'Page 6' })).toBeVisible();
    await search(page, 'Search Remote objects').fill('report');
    await expect(nav.getByRole('button', { name: 'Page 1', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(nav.getByRole('button', { name: 'Page 2', exact: true })).toHaveCount(0);
  });
});

test('a filter change through a held request is announced once, when it settles', async ({
  page,
}) => {
  await openTable(page, 'remote');
  // Every polite region of the table, including the filter's own: one message in all.
  await page.evaluate(() => {
    const log: string[] = [];
    (window as unknown as { politeLog: string[] }).politeLog = log;
    for (const region of document.querySelectorAll('.hielo-table [aria-live="polite"]')) {
      new MutationObserver(() => {
        if (region.textContent!.trim() !== '') {
          log.push(region.textContent!.trim());
        }
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
  });
  await page.getByRole('checkbox', { name: 'Hold requests' }).check();
  await addFilter(page, 'Type = csv');
  await page.waitForTimeout(400);
  await page.getByRole('checkbox', { name: 'Hold requests' }).uncheck();
  await page.getByRole('button', { name: 'Release requests' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { politeLog: string[] }).politeLog), {
      message: 'the filter change was not announced exactly once',
    })
    .toEqual(['Filter added: Type is csv. 24 matches']);
});

test('standalone search and filter parts drive an application view', async ({ page }) => {
  await page.goto('/#/table/composed');
  const list = page.getByRole('list', { name: 'Objects' });
  await expect(list.getByRole('listitem')).toHaveCount(10);
  await page.getByRole('searchbox', { name: 'Search objects' }).fill('invoice');
  await expect(list.getByRole('listitem').first()).toContainText('invoice');
  await expect(page.locator('.hielo-text-filter__count')).toHaveText('20 matches');
});

test('an authored text predicate and typed comparisons keep their grouping', async ({ page }) => {
  await page.goto('/#/table/composed');
  const objects = page.getByRole('list', { name: 'Objects' });
  const searchBox = page.getByRole('searchbox', { name: 'Search objects' });

  await page.getByRole('button', { name: 'Reports or small CSV files' }).click();
  await expect(objects.getByText(/report-007\.json/)).toBeVisible();
  await expect(objects.getByText(/snapshot-046\.csv/)).toBeVisible();
  await expect(objects.getByText(/export-002\.json/)).toHaveCount(0);

  await searchBox.fill('snapshot');
  await expect(objects.getByRole('listitem')).toHaveCount(1);
  await expect(objects.getByRole('listitem').first()).toContainText('snapshot-046.csv');

  await searchBox.fill('');
  await page.getByRole('button', { name: 'Small CSV files only' }).click();
  await expect(objects.getByRole('listitem')).toHaveText([
    /^report-001\.csv /,
    /^snapshot-046\.csv /,
    /^thumbnail-071\.csv /,
    /^invoice-096\.csv /,
  ]);
});

async function openAuthoredRemoteTable(page: Page) {
  await page.goto('/?custom-results#/table/remote');
  const table = page.locator('.hielo-table');
  await expect(table.locator('tbody tr[data-row-key]')).toHaveCount(20);
  return table;
}

async function recordTableAnnouncements(table: ReturnType<Page['locator']>) {
  const log = await table.evaluateHandle((element) => {
    const messages: string[] = [];
    for (const region of element.querySelectorAll('[aria-live="polite"]')) {
      new MutationObserver(() => {
        const text = region.textContent?.trim();
        if (text) messages.push(text);
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
    return messages;
  });
  return () => log.evaluate((messages) => messages);
}

test('authored table results report accepted counts and pages once', async ({ page }) => {
  const table = await openAuthoredRemoteTable(page);
  const recorded = await recordTableAnnouncements(table);
  const count = table.locator('.hielo-table__count');
  const first = 'Filter added: Type is csv. Accepted Filters: 24 matches, 20 shown, page 1';
  await expect(count).toHaveText('120 resources');
  await addFilter(page, 'Type = csv');
  await expect(count).toHaveText('24 matches');
  await expect.poll(recorded).toEqual([first]);

  const pager = pages(page, 'Remote objects pages');
  await pager.getByRole('button', { name: 'Next' }).click();
  await expect(pager.getByRole('button', { name: 'Page 2' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(table.locator('tbody tr[data-row-key]')).toHaveCount(4);
  const paged = [first, 'Loading', 'Accepted Pages: 24 matches, 4 shown, page 2'];
  await expect.poll(recorded).toEqual(paged);
  await expect(count).toHaveText('24 matches');

  await search(page, 'Search Remote objects').fill('zzz');
  await expect(count).toHaveText('0 matches');
  await expect.poll(recorded).toEqual([...paged, 'Accepted Filters: 0 matches, 0 shown, page 1']);
});

test('authored table results wait for remote settlement and keep failure and retry', async ({
  page,
}) => {
  const table = await openAuthoredRemoteTable(page);
  await page.getByRole('checkbox', { name: 'Report counts' }).uncheck();
  await expect(table.locator('tbody tr[data-row-key]')).toHaveCount(20);
  const recorded = await recordTableAnnouncements(table);
  const hold = page.getByRole('checkbox', { name: 'Hold requests' });
  const fail = page.getByRole('checkbox', { name: 'Fail requests' });
  const field = search(page, 'Search Remote objects');
  const busy = table.getByRole('grid');
  await hold.check();
  await field.fill('report');
  await expect(busy).toHaveAttribute('aria-busy', 'true');
  await expect(table.locator('tbody tr[data-stale]')).toHaveCount(20);
  expect(await recorded()).toEqual([]);

  await fail.check();
  await hold.uncheck();
  await page.getByRole('button', { name: 'Release requests' }).click();
  await expect(table.getByText("Couldn't load the latest results.")).toBeVisible();
  await expect(table.locator('[aria-live="assertive"]').last()).toHaveText(
    "Couldn't load. Retry is available.",
  );
  await expect(table.locator('tbody tr[data-row-key]')).toHaveCount(20);
  expect(await recorded()).toEqual([]);

  await fail.uncheck();
  await table.getByRole('button', { name: 'Retry' }).click();
  await expect(table.locator('tbody tr[data-row-key]')).toHaveCount(20);
  await expect
    .poll(async () => (await rowNames(page)).filter((name) => name.startsWith('report')))
    .toHaveLength(20);
  await expect
    .poll(recorded)
    .toEqual(['Loading', 'Accepted Filters: unknown matches, 20 shown, page 1']);
  await expect(table.locator('.hielo-table__count')).toHaveCount(0);
});
