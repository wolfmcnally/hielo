import { expect, test, type Page } from '@playwright/test';
import { addFilter, openTable, wordLines } from './fixtures';

test('the first remote load shows a loading view, and a held request dims stale rows', async ({
  page,
}) => {
  await page.goto('/#/table/remote');
  await expect(page.getByText('Loading', { exact: true }).first()).toBeVisible();
  await expect(page.locator('tbody tr[data-row-key^="objects/"]').first()).toBeVisible();
  await page.getByRole('checkbox', { name: 'Hold requests' }).check();
  await page
    .getByRole('navigation', { name: 'Remote objects pages' })
    .getByRole('button', { name: 'Page 2' })
    .click();
  await expect(page.locator('tbody tr[data-stale]').first()).toBeVisible();
  await expect(page.getByRole('grid')).toHaveAttribute('aria-busy', 'true');
  await page.getByRole('button', { name: 'Release requests' }).click();
  await expect(page.locator('tbody tr[data-stale]')).toHaveCount(0);
});

test('a failed load offers Retry and announces itself assertively', async ({ page }) => {
  await openTable(page, 'remote');
  await page.getByRole('checkbox', { name: 'Fail requests' }).check();
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(page.getByText("Couldn't load the latest results.")).toBeVisible();
  await expect(page.locator('.hielo-table [aria-live="assertive"]').last()).toHaveText(
    "Couldn't load. Retry is available.",
  );
  await page.getByRole('checkbox', { name: 'Fail requests' }).uncheck();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText("Couldn't load the latest results.")).toHaveCount(0);
});

test('no matches offers Clear filters, which restores the rows', async ({ page }) => {
  await openTable(page);
  await page.getByRole('searchbox', { name: 'Search Objects' }).fill('zzz');
  await expect(page.getByRole('heading', { name: 'No matches' })).toBeVisible();
  await page.getByRole('cell').getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('tbody tr[data-row-key^="objects/"]')).toHaveCount(20);
});

test('a page change scrolls the remote table to the top, and a selection does not', async ({
  page,
}) => {
  await openTable(page, 'remote');
  const region = page.getByRole('region', { name: 'Remote objects' });
  await region.evaluate((element) => (element.scrollTop = 200));
  // A row in view at that offset, so the click does not scroll.
  await page.getByRole('checkbox', { name: 'Select report-007.json' }).click();
  expect(await region.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
  await page
    .getByRole('navigation', { name: 'Remote objects pages' })
    .getByRole('button', { name: 'Page 2' })
    .click();
  await expect(page.locator('tbody tr').first()).toHaveAttribute(
    'data-row-key',
    'objects/events-021.csv',
  );
  await expect.poll(() => region.evaluate((element) => element.scrollTop)).toBe(0);
});

test('at 400 px wide the toolbar wraps and the page does not scroll sideways', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 800 });
  await openTable(page);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByRole('region', { name: 'Objects' })).toHaveAttribute('tabindex', '0');
  // Wrapping puts the toolbar's controls on more than one line, none beyond the viewport.
  const boxes = await page.locator('.hielo-table__toolbar > *').evaluateAll((items) =>
    items
      .map((item) => item.getBoundingClientRect())
      .filter((box) => box.width > 0)
      .map((box) => ({ top: Math.round(box.top), right: box.right })),
  );
  expect(new Set(boxes.map((box) => box.top)).size).toBeGreaterThan(1);
  expect(boxes.every((box) => box.right <= 400)).toBe(true);
});

test('at 360 px wide, cells keep words whole and a table with set widths scrolls sideways', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  // The objects table sets column widths (fixed layout): its unsized columns keep their minimum
  // width instead of shrinking to a sliver, so the table is wider than the phone and scrolls.
  await openTable(page);
  const objects = page.getByRole('region', { name: 'Objects' });
  await expect(objects.locator('tbody tr[data-row-key]').first()).toBeVisible();
  expect(
    await wordLines(objects.locator('tbody'), 'Filtered'),
    '"Filtered" breaks across lines',
  ).toBe(1);
  expect(
    await objects.evaluate((element) => element.scrollWidth > element.clientWidth),
    'the objects table squeezes instead of scrolling',
  ).toBe(true);
  // The controlled example sets no widths (automatic layout): a cell is as wide as its longest word.
  await page.goto('/#/table/controlled');
  const body = page.locator('.hielo-table__region tbody').first();
  await expect(body.locator('tr[data-row-key]').first()).toBeVisible();
  for (const word of ['parquet', 'Pin']) {
    expect(await wordLines(body, word), `"${word}" breaks across lines`).toBe(1);
  }
});

test('without counts, an empty later page offers the previous page and keeps the filter', async ({
  page,
}) => {
  await openTable(page, 'remote');
  await page.getByRole('checkbox', { name: 'Report counts' }).uncheck();
  await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
  // Raw objects fill exactly two pages; the count is unknown, so a third is offered.
  await addFilter(page, 'Reading state = Raw');
  await expect(page.locator('.hielo-table [aria-live="polite"]').last()).toHaveText(
    'Filter added: Reading state is Raw. Results updated',
  );
  const next = page
    .getByRole('navigation', { name: 'Remote objects pages' })
    .getByRole('button', { name: 'Next' });
  await next.click();
  await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
  await next.click();
  await expect(page.getByText('No resources on this page')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Previous page' })).toBeVisible();
  await expect(page.getByText('No matches')).toHaveCount(0);
  await expect(page.getByRole('list', { name: 'Filters' })).toHaveText(/Reading state is Raw/);
});

// The strings-and-locale page can start its server held (?hold) or failing (?fail), so the
// first load itself shows; its table pages five objects at a time.
const localeTable = (page: Page) =>
  page.locator('section[aria-labelledby="locale-table"] .hielo-table');

test('the first load shows placeholders, busy and named Loading, still under reduced motion', async ({
  page,
}) => {
  await page.goto('/?hold#/locale');
  const skeleton = localeTable(page).locator('[data-hielo-skeleton]');
  await expect(skeleton).toBeVisible();
  await expect(localeTable(page).getByRole('grid')).toHaveAttribute('aria-busy', 'true');
  await expect(skeleton.getByText('Loading', { exact: true })).toBeAttached();
  await expect(skeleton.locator('.hielo-skeleton__line'), 'not one line a row').toHaveCount(5);
  const pulse = () =>
    skeleton
      .locator('.hielo-skeleton__bar')
      .first()
      .evaluate((bar) => getComputedStyle(bar).animationName);
  expect(await pulse()).not.toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect(await pulse(), 'the placeholders pulse under reduced motion').toBe('none');
  await page.getByRole('checkbox', { name: 'Hold requests' }).uncheck();
  await page.getByRole('button', { name: 'Release held requests' }).click();
  await expect(localeTable(page).locator('tbody tr[data-row-key]')).toHaveCount(5);
  await expect(skeleton).toHaveCount(0);
  await expect(localeTable(page).getByRole('grid')).not.toHaveAttribute('aria-busy', 'true');
});

test('a failed first load says why and recovers through Retry', async ({ page }) => {
  await page.goto('/?fail#/locale');
  await expect(localeTable(page)).toContainText('The object store is unavailable (simulated)');
  await page.getByRole('checkbox', { name: 'Fail requests' }).uncheck();
  await localeTable(page).getByRole('button', { name: 'Retry' }).click();
  await expect(localeTable(page).locator('tbody tr[data-row-key]')).toHaveCount(5);
});

test('custom root text preserves request state, announcements, retry and known zero matches', async ({
  page,
}) => {
  await openTable(page, 'remote');
  const hold = page.getByRole('checkbox', { name: 'Hold requests' });
  const fail = page.getByRole('checkbox', { name: 'Fail requests' });
  const counts = page.getByRole('checkbox', { name: 'Report counts' });
  const retry = page.getByRole('button', { name: 'Retry', exact: true });
  const rows = page.locator('tbody tr[data-row-key^="objects/"]');
  const grid = page.getByRole('grid', { name: 'Remote objects' });
  const announcement = page.locator('.hielo-table [aria-live="assertive"]').last();

  await page.getByRole('checkbox', { name: 'Custom root status' }).check();
  await fail.check();
  await hold.check();
  await counts.uncheck();
  await expect(grid).toHaveAttribute('aria-busy', 'true');
  await expect(
    grid.getByText('Object store [loading]: Loading', { exact: true }).last(),
  ).toBeVisible();
  await expect(rows).toHaveCount(0);
  await page.getByRole('button', { name: 'Release requests' }).click();
  await expect(grid.getByText(/^Object store \[load-error\]:/)).toBeVisible();
  await expect(announcement).toHaveText("Couldn't load. Retry is available.");
  await fail.uncheck();
  await hold.uncheck();
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(rows.first()).toBeVisible();

  await counts.check();
  await expect(rows.first()).toBeVisible();
  await fail.check();
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(
    page.getByText("Object store [refresh-error]: Couldn't load the latest results."),
  ).toBeVisible();
  await expect(rows.first()).toBeVisible();
  await expect(announcement).toHaveText("Couldn't load. Retry is available.");
  await fail.uncheck();
  await retry.click();
  await expect(retry).toHaveCount(0);

  await page.getByRole('searchbox').fill('nonexistent-record-hielo');
  await expect(grid.getByRole('heading', { name: 'No matches' })).toBeVisible();
  await expect(page.locator('.hielo-table__count')).toHaveText('0 matches');
  await grid.getByRole('button', { name: 'Clear filters' }).click();
  await expect(rows.first()).toBeVisible();
});

test('custom initial loading replaces the skeleton and leaves retained rows alone', async ({
  page,
}) => {
  await openTable(page, 'remote');
  const grid = page.getByRole('grid', { name: 'Remote objects' });
  const hold = page.getByRole('checkbox', { name: 'Hold requests' });
  const release = page.getByRole('button', { name: 'Release requests' });
  const custom = page.getByTestId('custom-loading');
  const rows = grid.locator('tbody tr[data-row-key^="objects/"]');
  const count = page.locator('.hielo-table__count');
  await expect(count).toHaveText(/^[1-9][0-9]* resources$/);
  const resultCount = await count.innerText();

  await page.getByRole('checkbox', { name: 'Custom loading layout' }).check();
  await page.getByRole('checkbox', { name: 'Custom root status' }).check();
  await hold.check();
  await page.getByRole('radio', { name: 'Cursor pages' }).check();
  await expect(grid).toHaveAttribute('aria-busy', 'true');
  await expect(custom).toHaveText('Object store [loading]: Loading · Object listing');
  await expect(grid.locator('[data-hielo-skeleton]')).toHaveCount(0);
  await expect(
    grid.getByRole('gridcell', { name: 'Object store [loading]: Loading', exact: true }),
  ).toHaveCount(1);
  await expect(grid.locator('[aria-hidden="true"][inert]').filter({ has: custom })).toHaveCount(1);

  await release.click();
  await expect(rows.first()).toBeVisible();
  await expect(custom).toHaveCount(0);
  await expect(count).toHaveText(resultCount);
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(grid).toHaveAttribute('aria-busy', 'true');
  await expect(rows.first()).toBeVisible();
  await expect(custom).toHaveCount(0);
  await release.click();
  await expect(grid).not.toHaveAttribute('aria-busy', 'true');
  await expect(count).toHaveText(resultCount);
});

test('an authored root empty state leaves no-match recovery to the table', async ({ page }) => {
  await page.goto('/?empty-store#/table/remote');
  const grid = page.getByRole('grid', { name: 'Remote objects' });
  const authored = grid.getByRole('heading', { name: 'Object listing' });
  await expect(grid.getByRole('heading', { name: 'No resources' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Custom error and count layouts' }).check();
  await expect(authored).toBeVisible();
  await expect(grid.getByRole('heading', { name: 'No resources' })).toHaveCount(0);

  await page.getByRole('searchbox').fill('missing-in-empty-store');
  await expect(grid.getByRole('heading', { name: 'No matches' })).toBeVisible();
  await expect(authored).toHaveCount(0);
  await grid.getByRole('button', { name: 'Clear filters' }).click();
  await expect(authored).toBeVisible();
});

test('custom root layouts preserve accessible text, recovery, and known versus unknown counts', async ({
  page,
}) => {
  await openTable(page, 'remote');
  const grid = page.getByRole('grid', { name: 'Remote objects' });
  const hold = page.getByRole('checkbox', { name: 'Hold requests' });
  const fail = page.getByRole('checkbox', { name: 'Fail requests' });
  const reportCounts = page.getByRole('checkbox', { name: 'Report counts' });
  const release = page.getByRole('button', { name: 'Release requests' });
  const retry = page.getByRole('button', { name: 'Retry', exact: true });
  const refresh = page.getByRole('button', { name: 'Refresh', exact: true });
  const rows = grid.locator('tbody tr[data-row-key]');
  const error = page.getByTestId('custom-root-error');
  const count = page.getByTestId('custom-root-count');
  const announcement = page.locator('.hielo-table [aria-live="assertive"]').last();

  await page.getByRole('checkbox', { name: 'Custom error and count layouts' }).check();
  await expect(count).toHaveText(/^resources · [1-9][0-9]* resources$/);
  await expect(page.locator('[aria-hidden="true"][inert]').filter({ has: count })).toHaveCount(1);
  await hold.check();
  await fail.check();
  await reportCounts.uncheck();
  await expect(grid).toHaveAttribute('aria-busy', 'true');
  await release.click();
  await expect(error).toHaveText(/^load-error · /);
  await expect(rows).toHaveCount(0);
  await expect(count).toHaveCount(0);
  const firstError = 'The object store is unavailable (simulated)';
  await expect(
    grid.getByRole('gridcell', { name: `${firstError} Retry`, exact: true }),
  ).toHaveCount(1);
  await expect(grid.locator('[aria-hidden="true"][inert]').filter({ has: error })).toHaveCount(1);
  await expect(announcement).toHaveText("Couldn't load. Retry is available.");
  await fail.uncheck();
  await hold.uncheck();
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(rows.first()).toBeVisible();
  await expect(error).toHaveCount(0);
  await expect(count).toHaveCount(0);

  await reportCounts.check();
  await expect(count).toHaveText(/^resources · [1-9][0-9]* resources$/);
  await fail.check();
  await refresh.click();
  await expect(error).toHaveText("refresh-error · Couldn't load the latest results.");
  await expect(rows.first()).toBeVisible();
  await expect(count).toHaveText(/^resources · [1-9][0-9]* resources$/);
  await expect(announcement).toHaveText("Couldn't load. Retry is available.");
  await fail.uncheck();
  await retry.click();
  await expect(error).toHaveCount(0);
  await page.getByRole('searchbox').fill('nonexistent-record-hielo');
  await expect(grid.getByRole('heading', { name: 'No matches' })).toBeVisible();
  await expect(count).toHaveText('matches · 0 matches');
  await expect(count).toHaveAttribute('data-count', '0');
  const countSnapshot = await page.locator('.hielo-table__count').ariaSnapshot();
  expect(countSnapshot).toContain('0 matches');
  expect(countSnapshot).not.toContain('matches ·');
});
