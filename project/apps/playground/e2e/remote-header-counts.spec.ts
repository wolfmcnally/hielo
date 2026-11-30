import { expect, test } from '@playwright/test';

test('the remote Header separates reported totals, matches and loaded records', async ({
  page,
}) => {
  await page.goto('/?header-counts#/table/remote');
  const title = (total: number | 'unknown', matches: number | 'unknown') =>
    page.getByRole('heading', {
      level: 1,
      name: `Remote objects table (Total: ${total}, matches: ${matches})`,
      exact: true,
    });
  const loaded = (count: number) => page.getByText(`Loaded records: ${count}`, { exact: true });
  const rows = page.locator('tbody tr[data-row-key]');

  await expect(title(120, 120)).toBeVisible();
  await expect(loaded(20)).toBeVisible();
  await expect(rows).toHaveCount(20);

  await page.getByRole('button', { name: 'Custom filter', exact: true }).click();
  await expect(title(120, 48)).toBeVisible();
  await expect(loaded(20)).toBeVisible();
  await expect(rows).toHaveCount(20);

  await page.getByRole('button', { name: 'Page 3', exact: true }).click();
  await expect(loaded(8)).toBeVisible();
  await expect(rows).toHaveCount(8);
  await expect(title(120, 48)).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search Remote objects', exact: true }).fill('zzz');
  await expect(title(120, 0)).toBeVisible();
  await expect(loaded(0)).toBeVisible();
  await expect(rows).toHaveCount(0);

  await page.getByRole('searchbox', { name: 'Search Remote objects', exact: true }).fill('');
  await expect(title(120, 48)).toBeVisible();
  await page.getByRole('checkbox', { name: 'Report counts', exact: true }).uncheck();
  await expect(loaded(20)).toBeVisible();
  await expect(rows).toHaveCount(20);
  await expect(title('unknown', 'unknown')).toBeVisible();
});
