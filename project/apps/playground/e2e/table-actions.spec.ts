import { expect, test, type Page } from '@playwright/test';
import { expectFocus, openTable } from './fixtures';

const lastAction = (page: Page) => page.getByTestId('last-action');

test('a row menu runs an action on that row and reports it', async ({ page }) => {
  await openTable(page);
  await page.getByRole('button', { name: 'Actions for export-002.json' }).click();
  await page.getByRole('menuitem', { name: 'Download' }).click();
  await expect(lastAction(page)).toHaveText(
    JSON.stringify({
      action: 'download',
      scope: 'row',
      ids: ['objects/export-002.json'],
      records: ['objects/export-002.json'],
      complete: true,
      kind: 'local',
    }),
  );
  await expect(page.getByText('Download in progress')).toBeVisible();
  await expect(page.locator('.hielo-table [aria-live="polite"]').last()).toHaveText(
    'Download completed',
  );
});

test('bulk actions explain why they are unavailable, and act on every selected id', async ({
  page,
}) => {
  await openTable(page, 'remote');
  const bulk = page.getByRole('button', { name: 'Actions', exact: true });
  await expect(bulk).toHaveAttribute('aria-disabled', 'true');
  await expect(bulk).toHaveAccessibleDescription('Select resources first');
  await page.getByRole('checkbox', { name: 'Select report-001.csv' }).click();
  await page
    .getByRole('navigation', { name: 'Remote objects pages' })
    .getByRole('button', { name: 'Page 2' })
    .click();
  await page.getByRole('checkbox', { name: 'Select events-021.csv' }).click();
  await bulk.click();
  await page.getByRole('menuitem', { name: 'Download' }).click();
  await expect(lastAction(page)).toHaveText(
    JSON.stringify({
      action: 'download',
      scope: 'selection',
      ids: ['objects/report-001.csv', 'objects/events-021.csv'],
      // Only the shown page is loaded, so the event says it is incomplete.
      records: ['objects/events-021.csv'],
      complete: false,
      kind: 'remote',
    }),
  );
  // A pending action keeps its target although the selection changes.
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(page.getByText('Download in progress')).toBeVisible();
});

test('a failed action shows and announces its message on its own target', async ({ page }) => {
  await openTable(page);
  await page.getByRole('checkbox', { name: 'Fail actions' }).check();
  await page.getByRole('button', { name: 'Actions for report-001.csv' }).click();
  await page.getByRole('menuitem', { name: 'Deep-freeze' }).click();
  const row = page.locator('tr[data-row-key="objects/report-001.csv"]');
  await expect(row).toContainText('Deep-freeze failed: Access denied (simulated)');
  await expect(page.locator('.hielo-table [aria-live="assertive"]').last()).toHaveText(
    'Deep-freeze failed: Access denied (simulated)',
  );
});

test('an ineligible row action is disabled with its reason', async ({ page }) => {
  await openTable(page);
  await page.getByRole('button', { name: 'Actions for export-002.json' }).click();
  await expect(page.getByRole('menuitem', { name: /Deep-freeze/ })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await expect(page.getByRole('menuitem', { name: /Deep-freeze/ })).toContainText(
    'Already deep-frozen',
  );
});

test('deleting a row through its confirmation returns focus to the table', async ({ page }) => {
  await openTable(page);
  await page.getByRole('button', { name: 'Actions for report-001.csv' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete objects' });
  await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.locator('tr[data-row-key="objects/report-001.csv"]')).toHaveCount(0);
  await expectFocus(page, 'region:Objects');
});

test('cancelling the confirmation reports nothing and returns focus to the menu', async ({
  page,
}) => {
  await openTable(page);
  await page.getByRole('button', { name: 'Actions for report-001.csv' }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
  await page
    .getByRole('dialog', { name: 'Delete objects' })
    .getByRole('button', { name: 'Cancel' })
    .click();
  await expect(page.locator('tr[data-row-key="objects/report-001.csv"]')).toHaveCount(1);
  await expectFocus(page, 'button:Actions for report-001.csv');
  await page.waitForTimeout(300);
  await expect(page.locator('.hielo-table [aria-live="polite"]').last()).not.toHaveText(
    'Delete completed',
  );
});

test('a rule about every selected resource waits for a complete snapshot', async ({ page }) => {
  await openTable(page, 'remote');
  const bulk = page.getByRole('button', { name: 'Actions', exact: true });
  const freezing = page.getByRole('menuitem', { name: /Deep-freeze/ });
  const pages = page.getByRole('navigation', { name: 'Remote objects pages' });
  await pages.getByRole('button', { name: 'Page 2' }).click();
  await page.getByRole('checkbox', { name: 'Select thumbnail-023.log' }).click();
  await bulk.click();
  await expect(freezing).toHaveAttribute('aria-disabled', 'true');
  await expect(freezing).toContainText('Already deep-frozen');
  await page.keyboard.press('Escape');
  // A Raw object on page 1 is selected but not loaded: the rule cannot tell.
  await pages.getByRole('button', { name: 'Page 1' }).click();
  await page.getByRole('checkbox', { name: 'Select report-001.csv' }).click();
  await pages.getByRole('button', { name: 'Page 2' }).click();
  await expect(page.getByRole('checkbox', { name: 'Select thumbnail-023.log' })).toBeVisible();
  await bulk.click();
  await expect(freezing).not.toHaveAttribute('aria-disabled', 'true');
});
