import { expect, test } from '@playwright/test';

test('open-ended offset pagination numbers settled group pages and stops at a short page', async ({
  page,
}) => {
  await page.goto('/?group-offset#/table/grouped-listing');
  const pagination = page.getByRole('navigation', { name: 'Grouped resource listing pages' });
  const next = pagination.getByRole('button', { name: 'Next', exact: true });
  const previous = pagination.getByRole('button', { name: 'Previous', exact: true });
  const numbers = pagination.getByRole('button', { name: /^Page \d+$/ });
  const current = pagination.locator('[aria-current="page"]');
  const continuation = pagination.getByText('More pages may be available');

  await expect(page.getByRole('rowheader', { name: 'Archive', exact: true })).toBeVisible();
  await expect(next).toBeEnabled();
  await expect.soft(current).toHaveText('1', { timeout: 1_000 });
  await expect.soft(continuation).toBeVisible({ timeout: 1_000 });
  await next.click();
  await expect(page.getByRole('rowheader', { name: 'Reports', exact: true })).toBeVisible();
  await expect(next).toBeDisabled();

  await previous.click();
  await expect(page.getByRole('rowheader', { name: 'Archive', exact: true })).toBeVisible();
  await expect.soft(numbers).toHaveText(['1', '2'], { timeout: 1_000 });
  await expect.soft(continuation).toHaveCount(0, { timeout: 1_000 });

  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('rowheader', { name: 'Archive', exact: true })).toBeVisible();
  await expect.soft(numbers).toHaveText(['1'], { timeout: 1_000 });
  await expect.soft(continuation).toBeVisible({ timeout: 1_000 });
  await expect(current).toHaveText('1');
});

test('group pages and nested child pages advance independently', async ({ page }) => {
  await page.goto('/#/table/grouped-listing');
  const expandReports = page.getByRole('button', { name: 'Expand Reports' });
  const pagination = page.getByRole('navigation', { name: 'Grouped resource listing pages' });
  const next = pagination.getByRole('button', { name: 'Next', exact: true });
  const previous = pagination.getByRole('button', { name: 'Previous', exact: true });
  const quarterly = page.getByText('Quarterly report', { exact: true });
  const annual = page.getByText('Annual report', { exact: true });

  await expect(expandReports).toBeVisible();
  await expect(page.getByText('2 matching groups', { exact: true })).toBeVisible();
  await expect(quarterly).toHaveCount(0);
  await expandReports.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Collapse Reports' })).toBeFocused();
  await page.getByRole('button', { name: 'Expand Quarterly' }).click();
  await expect(quarterly).toBeVisible();

  await page.getByRole('button', { name: 'Show more in Reports' }).click();
  await expect(annual).toBeVisible();
  await expect(quarterly).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show more in Reports' })).toHaveCount(0);
  await expect(next).toBeEnabled();

  await next.click();
  await expect(page.getByText('Archive', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Expand Archive' })).toHaveCount(0);
  await expect(annual).toHaveCount(0);
  await expect(quarterly).toHaveCount(0);
  await expect(next).toBeDisabled();

  await previous.click();
  await expect(page.getByRole('rowheader', { name: 'Reports', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Collapse Reports' })).toBeVisible();
  await expect(page.getByText('Archive', { exact: true })).toHaveCount(0);
});

test('collapsing a group aborts its pending child listing and retires a late reply', async ({
  page,
}) => {
  await page.goto('/#/table/grouped-listing');
  const hold = page.getByRole('checkbox', { name: 'Hold the Reports request' });
  const release = page.getByRole('button', { name: 'Release held Reports request' });
  const aborted = page.getByTestId('held-report-abort');
  const expand = page.getByRole('button', { name: 'Expand Reports' });
  const collapse = page.getByRole('button', { name: 'Collapse Reports' });
  const retired = page.getByText('Retired report', { exact: true });

  await hold.check();
  await expand.click();
  await expect(release).toBeEnabled();
  await collapse.click();
  await expect(aborted).toHaveText('Aborted');
  await expect(expand).toBeVisible();

  await hold.uncheck();
  await expand.click();
  await expect(page.getByRole('button', { name: 'Expand Quarterly' })).toBeVisible();
  await release.click();
  await expect(release).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Expand Quarterly' })).toBeVisible();
  await expect(retired).toHaveCount(0);
});

test('an expired child listing is replaced only after an explicit retry', async ({ page }) => {
  await page.goto('/#/table/grouped-listing');
  const expired = page.getByRole('checkbox', { name: 'Expire the listing' });
  const reports = page.getByRole('button', { name: 'Expand Reports' });
  await expect(reports).toBeVisible();
  await expired.check();
  await reports.click();
  await expect(
    page.getByText('This group listing expired. Reload to start a new listing.'),
  ).toBeVisible();
  await expect(page.getByText('2 matching groups', { exact: true })).toHaveCount(0);

  await expired.uncheck();
  await expect(reports).toHaveCount(0);
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Expand Quarterly' })).toBeVisible();
  await expect(page.getByText('2 matching groups', { exact: true })).toBeVisible();
});

test('same-query refresh retires a child request even when the provider reuses its snapshot', async ({
  page,
}) => {
  await page.goto('/#/table/grouped-listing');
  const hold = page.getByRole('checkbox', { name: 'Hold the Reports request' });
  const release = page.getByRole('button', { name: 'Release held Reports request' });
  await hold.check();
  await page.getByRole('button', { name: 'Expand Reports' }).click();
  await expect(release).toBeEnabled();

  await hold.uncheck();
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByTestId('held-report-abort')).toHaveText('Aborted');
  await expect(page.getByRole('button', { name: 'Expand Quarterly' })).toBeVisible();
  await release.click();
  await expect(page.getByText('Retired report', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Expand Quarterly' })).toBeVisible();
});

test('a grouped branch renders authored error and empty states around its own Retry', async ({
  page,
}) => {
  await page.goto('/?empty-reports#/table/grouped-listing');
  const reports = page.getByRole('rowheader', { name: 'Reports', exact: true });
  const fail = page.getByRole('checkbox', { name: 'Fail requests' });
  const error = reports.locator('[data-state="error"][data-branch="reports"]');
  const empty = reports.locator('[data-state="empty"][data-branch="reports"]');
  const retry = reports.getByRole('button', { name: "Couldn't load Reports, retry" });

  await page.getByRole('checkbox', { name: 'Custom branch status' }).check();
  await fail.check();
  await reports.getByRole('button', { name: 'Expand Reports' }).click();
  await expect(error).toHaveText("Couldn't load Reports");
  await expect(retry).toHaveText('Retry');
  await expect(retry.locator('[data-state="error"]')).toHaveCount(0);
  await expect(empty).toHaveCount(0);

  await fail.uncheck();
  await retry.focus();
  await page.keyboard.press('Enter');
  await expect(empty).toHaveText('No items in Reports');
  await expect(error).toHaveCount(0);
  await expect(retry).toHaveCount(0);
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await next.click();
  const archive = page.getByRole('rowheader', { name: 'Archive', exact: true });
  await expect(archive).toBeVisible();
  await expect(archive.locator('[data-state="empty"]')).toHaveCount(0);
});

test('a held group continuation shows authored loading on the focused action', async ({ page }) => {
  await page.goto('/#/table/grouped-listing');
  const reports = page.getByRole('rowheader', { name: 'Reports', exact: true });
  await page.getByRole('checkbox', { name: 'Custom branch status' }).check();
  await reports.getByRole('button', { name: 'Expand Reports' }).click();
  await expect(reports.getByRole('button', { name: 'Show more in Reports' })).toBeVisible();
  await page.getByRole('button', { name: 'Expand Quarterly' }).click();
  const quarterly = page.getByText('Quarterly report', { exact: true });
  await expect(quarterly).toBeVisible();

  await page.getByRole('checkbox', { name: 'Hold the Reports request' }).check();
  const more = reports.getByRole('button', { name: 'Show more in Reports' });
  await more.focus();
  await page.keyboard.press('Enter');
  const loading = reports.getByRole('button', { name: 'Loading Reports' });
  await expect(loading.locator('[data-state="loading"][data-branch="reports"]')).toBeVisible();
  await expect(loading).toHaveAttribute('aria-busy', 'true');
  await expect(loading).toBeFocused();
  await expect(quarterly).toBeVisible();

  await page.getByRole('button', { name: 'Release held Reports request' }).click();
  await expect(page.getByText('Annual report', { exact: true })).toBeVisible();
  await expect(quarterly).toBeVisible();
  await expect(loading).toHaveCount(0);
});

test('a branch status snippet preserves the grouped row and keyboard loading action', async ({
  page,
}) => {
  await page.goto('/#/table/grouped-listing');
  const custom = page.getByRole('checkbox', { name: 'Custom branch status' });
  const hold = page.getByRole('checkbox', { name: 'Hold the Reports request' });
  const reports = page.getByRole('rowheader', { name: 'Reports', exact: true });
  const requests = page.getByTestId('reports-requests');
  await custom.check();
  await hold.check();
  await expect(requests).toHaveText('0');
  await reports.getByRole('button', { name: 'Expand Reports' }).click();
  await expect(reports.locator('[data-state="loading"][data-branch="reports"]')).toHaveText(
    'Loading Reports',
  );
  await expect(requests).toHaveText('1');

  await hold.uncheck();
  await reports.getByRole('button', { name: 'Collapse Reports' }).click();
  await reports.getByRole('button', { name: 'Expand Reports' }).click();
  const more = reports.getByRole('button', { name: 'Show more in Reports' });
  await expect(more.locator('[data-state="more"][data-branch="reports"]')).toBeVisible();
  await expect(requests).toHaveText('2');
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Annual report', { exact: true })).toBeVisible();
  await expect(requests).toHaveText('3');
  await expect(more).toHaveCount(0);
  await page.getByRole('button', { name: 'Release held Reports request' }).click();
  await expect(page.getByText('Retired report', { exact: true })).toHaveCount(0);
});
