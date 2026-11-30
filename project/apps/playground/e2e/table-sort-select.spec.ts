import { expect, test } from '@playwright/test';
import { openTable, rowNames } from './fixtures';

const table = (page: import('@playwright/test').Page) =>
  page.getByRole('table', { name: 'Objects' });
const summary = (page: import('@playwright/test').Page) => page.locator('.hielo-table__summary');

test.beforeEach(async ({ page }) => {
  await openTable(page);
});

test('a header sorts ascending, then toggles; Shift adds a described secondary key', async ({
  page,
}) => {
  await expect(
    page.getByRole('button', { name: 'Add or reverse a sort key', exact: true }),
  ).toHaveCount(0);
  const type = page.getByRole('button', { name: /^Type/ });
  await type.click();
  await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'ascending');
  await type.click();
  await expect(page.locator('th[aria-sort]')).toHaveAttribute('aria-sort', 'descending');
  expect((await rowNames(page))[0]).toMatch(/\.png$/);
  await page.getByRole('button', { name: /^Size/ }).click({ modifiers: ['Shift'] });
  await expect(page.locator('th[aria-sort]')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^Size/ })).toHaveAccessibleDescription(
    'Sort 2, ascending',
  );
  await expect(page.locator('.hielo-table [aria-live="polite"]').last()).toHaveText(
    'Sorted by Type, descending, then Size, ascending',
  );
});

test('sorting keeps a row node and its selection', async ({ page }) => {
  // Every events object is on the first page both unsorted and sorted by name.
  const row = table(page).locator('tr[data-row-key="objects/events-003.log"]');
  await row.getByRole('checkbox').click();
  await row.evaluate((node) => ((window as unknown as { kept: Element }).kept = node));
  await page.getByRole('button', { name: /^Name/ }).click();
  await expect(page.locator('tbody tr').first()).toHaveAttribute('data-row-key', /events/);
  expect(await row.evaluate((node) => (window as unknown as { kept: Element }).kept === node)).toBe(
    true,
  );
  await expect(row.getByRole('checkbox')).toBeChecked();
});

test('selection survives sorting and paging, and a text change clears it with one announcement', async ({
  page,
}) => {
  await page.getByRole('checkbox', { name: 'Select report-001.csv' }).click();
  await page.getByRole('checkbox', { name: 'Select export-002.json' }).click();
  await page.getByRole('button', { name: /^Size/ }).click();
  await page
    .getByRole('navigation', { name: 'Objects pages' })
    .getByRole('button', { name: 'Page 2' })
    .click();
  await expect(summary(page)).toContainText('2 selected');
  await page.getByRole('searchbox', { name: 'Search Objects' }).fill('events');
  await expect(summary(page)).toContainText('0 selected');
  await expect(page.locator('.hielo-table [aria-live="polite"]').last()).toHaveText(
    '20 matches. Selection cleared.',
  );
});

test('Shift selects a range by pointer and by Shift+Space', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Select report-001.csv' }).click();
  await page
    .getByRole('checkbox', { name: 'Select snapshot-004.parquet' })
    .click({ modifiers: ['Shift'] });
  await expect(summary(page)).toContainText('4 selected');
  await page.getByRole('checkbox', { name: 'Select report-007.json' }).click();
  await page.getByRole('checkbox', { name: 'Select snapshot-010.png' }).focus();
  await page.keyboard.press('Shift+Space');
  await expect(summary(page)).toContainText('8 selected');
});

test('a Shift+Space press abandoned before its release never turns a later click into a range', async ({
  page,
}) => {
  await page.getByRole('checkbox', { name: 'Select report-001.csv' }).click();
  await page.getByRole('checkbox', { name: 'Select snapshot-004.parquet' }).focus();
  await page.keyboard.down('Shift');
  await page.keyboard.down('Space');
  await page.getByRole('checkbox', { name: 'Select report-007.json' }).focus();
  await page.keyboard.up('Space');
  await page.keyboard.up('Shift');
  // The same control, activated without a key or a pointer.
  await page
    .getByRole('checkbox', { name: 'Select snapshot-004.parquet' })
    .evaluate((box: HTMLInputElement) => box.click());
  await expect(summary(page)).toContainText('2 selected');
});

test('the page checkbox selects the page, shows mixed, clears it and keeps other pages', async ({
  page,
}) => {
  const all = page.getByRole('checkbox', { name: 'Select all on this page' });
  const pages = page.getByRole('navigation', { name: 'Objects pages' });
  await pages.getByRole('button', { name: 'Page 2' }).click();
  await page.getByRole('checkbox', { name: 'Select report-025.png' }).click();
  await pages.getByRole('button', { name: 'Page 1' }).click();
  await all.click();
  // One row on the page is locked.
  await expect(summary(page)).toContainText('20 selected');
  await page.getByRole('checkbox', { name: 'Select report-001.csv' }).click();
  expect(await all.evaluate((input: HTMLInputElement) => input.indeterminate)).toBe(true);
  await all.click();
  await expect(summary(page)).toContainText('20 selected');
  await all.click();
  await expect(summary(page)).toContainText('1 selected');
});

test('a locked row is focusable, explains itself, and Space leaves selection unchanged', async ({
  page,
}) => {
  const locked = page.getByRole('checkbox', { name: 'Select thumbnail-005.png' });
  await locked.focus();
  await expect(locked).toHaveAccessibleDescription('Under legal hold');
  await expect(page.locator('.hielo-selection__reason:popover-open')).toHaveText(
    'Under legal hold',
  );
  await page.keyboard.press('Space');
  await expect(locked).not.toBeChecked();
  await expect(summary(page)).toContainText('0 selected');
});
