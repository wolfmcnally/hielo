import { expect, test } from '@playwright/test';

test('sticky offsets follow leaf identity when header cells span earlier rows', async ({
  page,
}) => {
  await page.goto('/#/table');
  await page.getByRole('checkbox', { name: 'Sticky header and columns' }).check();
  const region = page.getByRole('region', { name: 'Objects', exact: true });
  const table = region.getByRole('table', { name: 'Objects' });
  const head = table.locator(':scope > thead');
  const name = head.locator('th[data-column-key="name"]');
  const type = head.locator('th[data-column-key="type"]');
  const select = head.locator('th[data-column-kind="select"]');
  const rowType = table
    .locator(':scope > tbody > tr[data-row-key]')
    .first()
    .locator('td[data-column-key="type"]');
  await expect(type).toHaveAttribute('data-sticky', 'start');

  // The renderer still emits flat leaves. Replace the two structural leaf headers with the
  // equivalent native rowspans a future mixed-depth renderer will emit above later data leaves.
  await head.evaluate((section: HTMLTableSectionElement) => {
    const first = section.rows[0]!;
    const last = section.rows[1]!;
    for (const kind of ['select', 'actions']) {
      const leaf = last.querySelector<HTMLTableCellElement>(`[data-column-kind="${kind}"]`)!;
      const spanning = leaf.cloneNode(true) as HTMLTableCellElement;
      spanning.rowSpan = 2;
      first.querySelector(`[data-column-kind="${kind}-group"]`)!.replaceWith(spanning);
      leaf.remove();
    }
  });
  // Not toHaveJSProperty: in Playwright 1.65.1 Firefox it crashes the page when the locator is
  // scoped by a region named through aria-labelledby, as this table's region is.
  await expect(select).toHaveAttribute('rowspan', '2');
  await expect(head.locator('tr').last().locator('th[data-column-kind="select"]')).toHaveCount(0);
  await region.evaluate((element) => {
    element.scrollLeft = 350;
    element.scrollTop = 90;
  });
  await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await expect
    .poll(async () => {
      const selectBounds = (await select.boundingBox())!;
      const nameBounds = (await name.boundingBox())!;
      const typeBounds = (await type.boundingBox())!;
      const bodyBounds = (await rowType.boundingBox())!;
      return Math.max(
        Math.abs(selectBounds.x + selectBounds.width - nameBounds.x),
        Math.abs(nameBounds.x + nameBounds.width - typeBounds.x),
        Math.abs(typeBounds.x - bodyBounds.x),
      );
    })
    .toBeLessThan(1);
});
