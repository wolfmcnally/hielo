import { expect, test, type Locator } from '@playwright/test';

const bounds = async (cell: Locator) => {
  const box = await cell.boundingBox();
  if (box === null) throw new Error('Expected a mounted table cell');
  return box;
};

test('a virtualized ResourceTable follows native body span geometry and keyboard ownership', async ({
  page,
}) => {
  await page.goto('/#/table/spanned-header');
  const region = page.getByRole('region', { name: 'Virtualized body spans' });
  const grid = region.getByRole('grid');
  const row = (n: number) => grid.locator(`tbody > tr[data-row-key="span-${n}"]`);
  const cell = (n: number, column: string) =>
    row(n).locator(`:scope > [data-column-key="${column}"]`);
  const owner = cell(24, 'actual');
  const covered = cell(32, 'low');
  const after = cell(36, 'actual');
  const scrollToBand = () =>
    region.evaluate((element) => {
      element.scrollTop = 30 * 40;
    });

  await expect(grid).toHaveAttribute('aria-rowcount', '81');
  await expect(owner).toHaveCount(0);
  await expect(cell(1, 'row')).toHaveAttribute('role', 'rowheader');
  await cell(1, 'actual').focus();

  await scrollToBand();
  await expect(owner).toHaveAttribute('rowspan', '12');
  await expect(cell(32, 'actual')).toHaveCount(0);
  await expect(row(2)).toHaveCount(0);
  await expect(cell(1, 'actual')).toBeFocused();
  await expect(grid.locator('tbody[aria-hidden="true"] tr[data-hielo-spacer]').first()).toHaveCount(
    1,
  );
  await expect
    .poll(() =>
      owner.evaluate((td) => {
        const body = td.closest('tbody')!;
        const before = body.previousElementSibling;
        const gap = before?.querySelector('tr[data-hielo-spacer]');
        return {
          gapHeight: (gap?.getBoundingClientRect().height ?? 0) > 500,
          dataRows: body.rows.length,
          bodyHasSpacer: body.querySelector('tr[data-hielo-spacer]') !== null,
        };
      }),
    )
    .toEqual({ gapHeight: true, dataRows: 12, bodyHasSpacer: false });

  await expect
    .poll(async () => {
      const view = await bounds(region);
      const span = await bounds(owner);
      const visible = await bounds(covered);
      return span.y < view.y && visible.y >= view.y && visible.y < view.y + view.height;
    })
    .toBe(true);
  const span = await bounds(owner);
  const firstRow = await bounds(row(24));
  const lastRow = await bounds(row(35));
  const coveredBox = await bounds(covered);
  const actualHeader = await bounds(grid.getByRole('columnheader', { name: 'Actual' }));
  const lowHeader = await bounds(grid.getByRole('columnheader', { name: 'Low' }));
  expect(span.y).toBeCloseTo(firstRow.y, 0);
  expect(span.y + span.height).toBeCloseTo(lastRow.y + lastRow.height, 0);
  expect(span.x).toBeCloseTo(actualHeader.x, 0);
  expect(span.width).toBeCloseTo(actualHeader.width, 0);
  expect(coveredBox.x).toBeCloseTo(lowHeader.x, 0);

  await covered.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(owner).toBeFocused();
  await expect(row(36)).toHaveCount(0);
  await expect
    .poll(() =>
      owner.evaluate((td) => {
        const next = td.closest('tbody')?.nextElementSibling;
        const gap = next?.querySelector('tr[data-hielo-spacer]');
        return (gap?.getBoundingClientRect().height ?? 0) > 0;
      }),
    )
    .toBe(true);
  await page.keyboard.press('ArrowDown');
  await expect(after).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(owner).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(after).toBeFocused();

  await page.keyboard.press('Control+End');
  await expect(cell(80, 'low')).toBeFocused();
  await expect(cell(78, 'actual')).toHaveAttribute('rowspan', '3');
  await expect(owner).toHaveCount(0);

  // The ordinary remote path keeps its row and cell keyboard model.
  await page.goto('/#/scale/remote/treegrid');
  const remote = page.getByRole('treegrid');
  const remoteRow = remote.locator('tbody > tr[data-row-key]').first();
  await expect(remoteRow).toBeVisible();
  await expect(remote.locator('tbody td[rowspan]')).toHaveCount(0);
  const remoteName = remoteRow.locator('[data-column-key="name"]');
  await remoteName.focus();
  await expect(remoteName).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(remoteRow.locator('[data-column-key="kind"]')).toBeFocused();
});
