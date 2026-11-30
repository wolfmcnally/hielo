import { expect, test, type Page } from '@playwright/test';
import { expectFocus, focused, openTable } from './fixtures';

const editor = (page: Page) => page.getByRole('textbox', { name: 'Edit Name of report-001.csv' });
const assertive = (page: Page) => page.locator('.hielo-table [aria-live="assertive"]').last();

test.beforeEach(async ({ page }) => {
  await openTable(page);
  await page.getByRole('checkbox', { name: 'Editable names' }).check();
  await expect(page.getByRole('grid', { name: 'Objects' })).toBeVisible();
});

test('Enter starts editing, Escape cancels and returns focus to the cell', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await expect(editor(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(editor(page)).toHaveCount(0);
  await expectFocus(page, 'rowheader:report-001.csv');
});

test('a validation message blocks the save', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await editor(page).fill('  ');
  await page.keyboard.press('Enter');
  await expect(editor(page)).toHaveAccessibleDescription('Enter a name');
  await expect(editor(page)).toHaveAttribute('aria-invalid', 'true');
  await expect(assertive(page)).toHaveText('Enter a name');
});

test('a held save shows the submitted value; a rejection reverts with its message', async ({
  page,
}) => {
  await page.getByRole('checkbox', { name: 'Hold saves' }).check();
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await editor(page).fill('renamed.csv');
  await page.keyboard.press('Enter');
  await expect(editor(page)).toHaveAttribute('readonly', '');
  await expect(editor(page)).toHaveValue('renamed.csv');
  await page.keyboard.press('Escape');
  await expect(editor(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Reject held saves' }).click();
  await expect(editor(page)).toHaveAccessibleDescription('The store rejected the name (simulated)');
  await expect(editor(page)).toBeFocused();
  // Focus never left the input, so the failure must reach the user as an announcement.
  await expect(assertive(page)).toHaveText(
    'Saving Name of report-001.csv failed: The store rejected the name (simulated)',
  );
  await page.keyboard.press('Escape');
  await expect(page.locator('tr[data-row-key="objects/report-001.csv"] th')).toContainText(
    'report-001.csv',
  );
});

test('a successful save shows the canonical value', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await editor(page).fill('renamed.csv');
  await page.keyboard.press('Enter');
  await expect(page.locator('tr[data-row-key="objects/report-001.csv"] th')).toContainText(
    'renamed.csv',
  );
  await expectFocus(page, 'rowheader:renamed.csv');
});

test('a save rejected after paging away neither reopens nor takes focus', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Hold saves' }).check();
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await editor(page).fill('renamed.csv');
  await page.keyboard.press('Enter');
  await page
    .getByRole('navigation', { name: 'Objects pages' })
    .getByRole('button', { name: 'Page 2' })
    .click();
  await page.getByRole('button', { name: 'Reject held saves' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.hielo-table [aria-live="assertive"]').last()).toHaveText(
    'Saving Name of report-001.csv failed: The store rejected the name (simulated)',
  );
  expect(await focused(page)).toBe('button:Reject held saves');
});

test('one edit is current: starting another closes the first, and its late failure stays closed', async ({
  page,
}) => {
  await page.getByRole('checkbox', { name: 'Hold saves' }).check();
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await editor(page).fill('renamed.csv');
  await page.keyboard.press('Enter');
  await expect(editor(page)).toHaveAttribute('readonly', '');
  await page.getByRole('button', { name: 'Edit Name of export-002.json' }).click();
  const second = page.getByRole('textbox', { name: 'Edit Name of export-002.json' });
  await expect(second).toBeFocused();
  // A third edit, started by a script rather than a click outside, closes the second, which
  // was not submitted.
  await page
    .getByRole('button', { name: 'Edit Name of events-003.log' })
    .evaluate((button) => (button as HTMLButtonElement).click());
  await expect(second).toHaveCount(0);
  const third = page.getByRole('textbox', { name: 'Edit Name of events-003.log' });
  await expect(third).toBeFocused();
  await page
    .getByRole('button', { name: 'Reject held saves' })
    .evaluate((button) => (button as HTMLButtonElement).click());
  await expect(assertive(page)).toHaveText(
    'Saving Name of report-001.csv failed: The store rejected the name (simulated)',
  );
  await expect(editor(page)).toHaveCount(0);
  await expect(third).toBeFocused();
});

test('a number column edits its raw value and saves it as text', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Size of report-001.csv' }).click();
  const size = page.getByRole('spinbutton', { name: 'Edit Size of report-001.csv' });
  await expect(size).toHaveValue('512');
  await size.fill('12345');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('last-save')).toHaveText(
    JSON.stringify({ column: 'size', value: '12345' }),
  );
  await expect(page.locator('tr[data-row-key="objects/report-001.csv"]')).toContainText('12.1 KB');
});

test('a click outside cancels an editor not yet submitted', async ({ page }) => {
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await editor(page).fill('renamed.csv');
  await page.getByRole('heading', { name: 'Objects table' }).click();
  await expect(editor(page)).toHaveCount(0);
  await expect(page.locator('tr[data-row-key="objects/report-001.csv"] th')).toContainText(
    'report-001.csv',
  );
  // A click on another row's edit button lands there although this editor closes first.
  await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  await page.getByRole('button', { name: 'Edit Name of export-002.json' }).click();
  await expect(editor(page)).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Edit Name of export-002.json' })).toBeFocused();
});
