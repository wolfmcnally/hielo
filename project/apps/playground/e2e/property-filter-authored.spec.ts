import { expect, test } from '@playwright/test';

import { pressTab, tabKey } from './fixtures';

test.beforeEach(async ({ page }) => {
  await page.goto('/#/table/authored-filters');
  await expect(page.getByRole('heading', { name: 'Authored filter controls' })).toBeVisible();
});

test('authored actions have distinct tab stops and announce only accepted results', async ({
  page,
}) => {
  await page.clock.install();
  const input = page.getByRole('combobox', { name: 'Filter objects' });
  const apply = page.getByRole('button', { name: 'Apply typed filter' });
  const clear = page.getByRole('button', { name: 'Clear property filters' });
  const help = page.getByRole('button', { name: 'Filter help' });
  const decline = page.getByRole('checkbox', { name: 'Decline filter proposals' });
  const accepted = page.getByTestId('accepted-query');
  const proposed = page.getByTestId('proposed-query');
  const live = page.locator('.hielo-property-filter [aria-live="polite"]');
  const unfiltered = '{"page":{"kind":"offset","index":1,"size":2}}';

  await expect(apply).toHaveAttribute('aria-disabled', 'true');
  await expect(clear).toHaveAttribute('aria-disabled', 'true');
  await input.fill('Size in bytes < 1000');
  await page.getByRole('button', { name: 'Apply', exact: true }).press(tabKey(page));
  await expect(apply).toBeFocused();
  await pressTab(page);
  await expect(clear).toBeFocused();
  await pressTab(page);
  await expect(help).toBeFocused();
  await page.keyboard.press('Space');
  await expect(help).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('For example, enter Size in bytes < 1000.')).toBeVisible();
  await expect(proposed).toHaveText('null');
  await expect(input).toHaveValue('Size in bytes < 1000');

  await pressTab(page, { shift: true });
  await pressTab(page, { shift: true });
  await expect(apply).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(apply).toBeFocused();
  await expect(accepted).toContainText('"operator":"<","value":1000');
  await expect(accepted).toContainText('"index":1');
  await expect(live, 'The accepted apply did not announce its authored result').toHaveText(
    /^Object listing\. Filter added: .+\. 1 match\.?$/,
  );

  await decline.check();
  await clear.press('Space');
  await expect(proposed).toHaveText(unfiltered);
  await expect(accepted).toContainText('"operator":"<","value":1000');
  await page.clock.fastForward(200);
  await expect(live).toContainText('Filter added');

  await decline.uncheck();
  await clear.press('Enter');
  await expect(clear).toBeFocused();
  await expect(accepted).toHaveText(unfiltered);
  await expect(live).toHaveText(/^Object listing\. Filters cleared\. 8 matches\.?$/);
});

test('a malformed authored operand stays outside the controlled query', async ({ page }) => {
  const input = page.getByRole('combobox', { name: 'Filter objects' });
  await input.fill('Size in bytes');
  await input.press(tabKey(page));
  await expect(page.getByRole('button', { name: 'is', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'less than', exact: true }).press('Enter');
  await expect(input).toHaveValue('Size in bytes < ');
  const bytes = page.getByRole('textbox', { name: 'Size in bytes' });
  await bytes.fill('12 kB');
  await bytes.press('Enter');
  await expect(input).toHaveAccessibleDescription('Enter a number');
  await expect(bytes).toBeFocused();
  await expect(page.getByTestId('proposed-query')).toHaveText('null');
  await expect(page.getByTestId('accepted-query')).toHaveText(
    '{"page":{"kind":"offset","index":2,"size":2}}',
  );
  await bytes.fill('1000');
  await bytes.press('Enter');
  await expect(page.getByRole('list', { name: 'Objects' }).getByRole('listitem')).toHaveText([
    'report-001.csv',
  ]);
  await expect(input).toBeFocused();
  await expect(page.getByTestId('accepted-query')).toContainText('"operator":"<","value":1000');
});

test('authored filename controls retry a malformed page and still need query acceptance', async ({
  page,
}) => {
  await page.getByRole('checkbox', { name: 'Malform the next continuation' }).check();
  const decline = page.getByRole('checkbox', { name: 'Decline filter proposals' });
  await decline.check();
  const input = page.getByRole('combobox', { name: 'Filter objects' });
  await input.fill('Name');
  await page.getByRole('button', { name: 'is', exact: true }).click();
  await input.fill('Name = exp');
  const first = page.getByRole('button', { name: 'File export-002.json' });
  const second = page.getByRole('button', { name: 'File export-008.log' });
  const rows = page.getByRole('list', { name: 'Objects' }).getByRole('listitem');
  await expect(first).toBeVisible();
  await page.getByRole('button', { name: 'Load more values' }).press('Enter');
  await expect(page.getByTestId('operand-status')).toHaveText(
    'Could not load more file suggestions',
  );
  await expect(page.locator('.hielo-property-filter [aria-live="polite"]')).toHaveText(
    'Could not load more file suggestions',
  );
  await expect(first).toBeVisible();
  await expect(second).toHaveCount(0);
  const retry = page.getByRole('button', { name: 'Retry loading values' });
  await retry.press('Enter');
  await expect(second).toBeVisible();
  await expect(retry).toBeFocused();
  await expect(input).toHaveValue('Name = exp');
  await expect(page.getByTestId('proposed-query')).toHaveText('null');

  await first.press('Enter');
  await expect(input).toBeFocused();
  await expect(page.getByTestId('proposed-query')).toContainText('"value":"export-002.json"');
  await expect(page.getByTestId('accepted-query')).toHaveText(
    '{"page":{"kind":"offset","index":2,"size":2}}',
  );
  await expect(rows).toHaveText(['events-003.log', 'snapshot-004.parquet']);

  await decline.uncheck();
  await input.fill('Name = exp');
  await first.press('Enter');
  await expect(rows).toHaveText(['export-002.json']);
  await expect(page.getByTestId('accepted-query')).toContainText(
    '"page":{"kind":"offset","index":1,"size":2}',
  );
});
