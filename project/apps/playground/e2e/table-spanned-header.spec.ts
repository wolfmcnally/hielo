import { expect, test } from '@playwright/test';

test('authored rowspans skip the same header owner and preserve the preferred column', async ({
  page,
}) => {
  await page.goto('/#/table/spanned-header');
  const grid = page.getByRole('grid', { name: 'Usage grid' });
  const header = (name: string) => grid.getByRole('columnheader', { name, exact: true });
  const rowHeader = grid.getByRole('rowheader', { name: 'Q1', exact: true });
  const high = header('High');
  const forecast = header('Forecast');
  const usage = header('Usage');
  const account = header('Account');

  await expect(account).toHaveJSProperty('rowSpan', 0);
  await account.focus();
  await page.keyboard.press('ArrowDown');
  await expect(rowHeader).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(account).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(usage).toBeFocused();

  await high.focus();
  await page.keyboard.press('ArrowUp');
  await expect(forecast).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(usage).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(forecast).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(high).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(grid.getByRole('gridcell', { name: '30', exact: true })).toBeFocused();

  await high.focus();
  await page.keyboard.press('Home');
  await expect(account).toBeFocused();
});

test('authored column sizing preserves header alignment and sticky intersections', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 760 });
  await page.goto('/#/table/spanned-header');
  const region = page.getByRole('region', { name: 'Usage grid' });
  const grid = region.getByRole('grid');
  const account = grid.getByRole('columnheader', { name: 'Account' });
  const actual = grid.getByRole('columnheader', { name: 'Actual' });
  const usage = grid.getByRole('columnheader', { name: 'Usage' });

  await expect(account).toHaveAttribute('scope', 'col');
  await expect(account).toHaveAttribute('rowspan', '0');
  // Not toHaveJSProperty: in Playwright 1.65.1 Firefox it crashes the page when the locator is
  // scoped by a region named through aria-labelledby, as this table's region is.
  await expect(actual).toHaveAttribute('rowspan', '2');
  await expect(usage).toHaveAttribute('scope', 'colgroup');
  const associations = await grid
    .getByRole('gridcell', { name: '30', exact: true })
    .evaluate((cell: HTMLTableCellElement) =>
      cell.headers
        .split(' ')
        .map((id) => cell.ownerDocument.getElementById(id)?.textContent?.trim()),
    );
  expect(associations).toEqual(['Q1', 'Usage', 'Forecast', 'High']);

  const columns = () =>
    grid.evaluate((table) =>
      ['account', 'actual', 'low', 'high'].map((key) => {
        const bounds = (section: string) =>
          table.querySelector(`${section} [data-column-key="${key}"]`)!.getBoundingClientRect();
        const head = bounds('thead');
        const body = bounds('tbody');
        return {
          width: Math.round(head.width),
          alignment: Math.round(
            Math.abs(head.left - body.left) + Math.abs(head.right - body.right),
          ),
        };
      }),
    );
  const wide = await columns();
  expect(wide.map(({ alignment }) => alignment)).toEqual([0, 0, 0, 0]);
  expect(wide.map(({ width }) => width)).toEqual([130, 140, expect.any(Number), 160]);
  expect(wide[2]!.width).toBeGreaterThan(150);

  await page.setViewportSize({ width: 440, height: 760 });
  await expect.poll(columns).toEqual([
    { width: 130, alignment: 0 },
    { width: 140, alignment: 0 },
    { width: 150, alignment: 0 },
    { width: 160, alignment: 0 },
  ]);
  const before = await usage.boundingBox();
  expect(before).not.toBeNull();
  await region.evaluate((element) => element.scrollTo(72, 196));
  const placement = () =>
    region.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const head = element.querySelector('thead')!.getBoundingClientRect();
      const corner = element.querySelector('thead [data-column-key="account"]')!;
      const pinned = corner.getBoundingClientRect();
      const pinnedBody = element
        .querySelector('tbody [data-column-key="account"]')!
        .getBoundingClientRect();
      const hit = element.ownerDocument.elementFromPoint(pinned.right - 5, head.top + 12);
      return {
        left: pinned.left - bounds.left - element.clientLeft,
        bodyLeft: pinnedBody.left - bounds.left - element.clientLeft,
        cornerOnTop: hit?.closest('th, td') === corner,
        top: head.top - bounds.top - element.clientTop,
        height: pinned.height - head.height,
        x: element.scrollLeft,
        y: element.scrollTop,
      };
    });
  await expect.poll(placement).toMatchObject({ x: 72, y: 196 });
  const scrolled = await placement();
  expect(scrolled.left).toBeCloseTo(0, 0);
  expect(scrolled.bodyLeft).toBeCloseTo(0, 0);
  expect(scrolled.cornerOnTop).toBe(true);
  expect(scrolled.top).toBeCloseTo(12, 0);
  expect(scrolled.height).toBeCloseTo(0, 0);
  const after = await usage.boundingBox();
  expect(before!.x - after!.x).toBeCloseTo(72, 0);
});

test('authored body rowspans own covered grid coordinates', async ({ page }) => {
  await page.goto('/#/table/spanned-header');
  const grid = page.getByRole('grid', { name: 'Usage grid' });
  const cell = (name: string) => grid.getByRole('gridcell', { name, exact: true });
  const owner = cell('110');
  const coveredRowLow = cell('220');

  await expect(owner).toHaveAttribute('rowspan', '2');
  await expect(coveredRowLow).toHaveJSProperty('cellIndex', 1);
  await expect(cell('120')).toHaveJSProperty('cellIndex', 2);
  const span = (await owner.boundingBox())!;
  const low = (await coveredRowLow.boundingBox())!;
  expect(span.x).toBeCloseTo((await cell('10').boundingBox())!.x, 0);
  expect(low.x).toBeCloseTo((await cell('120').boundingBox())!.x, 0);
  expect(low.y).toBeGreaterThan(span.y);
  expect(low.y + low.height).toBeCloseTo(span.y + span.height, 0);

  await coveredRowLow.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(grid.locator(':focus')).toHaveText('110');

  await cell('10').focus();
  await page.keyboard.press('ArrowDown');
  await expect(owner).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(cell('310')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(owner).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(cell('10')).toBeFocused();
});

test('a bounded body band keeps an offscreen rowspan origin mounted while it is needed', async ({
  page,
}) => {
  await page.goto('/#/table/spanned-header');
  const region = page.getByRole('region', { name: 'Rowspan in a bounded row band' });
  const grid = region.getByRole('grid');
  const cell = (name: string) => grid.getByRole('gridcell', { name, exact: true });
  const owner = cell('91');
  const covered = cell('112');
  const afterSpan = cell('131');

  await expect(grid).toHaveAttribute('aria-rowcount', '25');
  await expect(grid.locator('tbody tr[data-row-key]')).toHaveCount(8);
  await expect(grid.locator('tbody tr[data-row-key="band-8"]')).toHaveCount(0);
  await expect(grid.locator('tbody tr[data-row-key="band-17"]')).toHaveCount(0);
  await expect(grid.locator('tbody[aria-hidden="true"] tr[data-hielo-spacer]')).toHaveCount(2);
  await expect(owner).toHaveAttribute('rowspan', '4');
  await expect(owner.locator('..')).toHaveAttribute('aria-rowindex', '10');
  await expect(covered.locator('..')).toHaveAttribute('aria-rowindex', '12');

  await covered.focus();
  await expect(covered).toBeFocused();
  await expect
    .poll(async () => {
      const view = (await region.boundingBox())!;
      const span = (await owner.boundingBox())!;
      const target = (await covered.boundingBox())!;
      return span.y < view.y && target.y >= view.y && target.y < view.y + view.height;
    })
    .toBe(true);
  const span = (await owner.boundingBox())!;
  const lastCovered = (await cell('122').boundingBox())!;
  expect(span.x).toBeCloseTo((await afterSpan.boundingBox())!.x, 0);
  expect((await covered.boundingBox())!.x).toBeCloseTo(lastCovered.x, 0);
  expect(span.y + span.height).toBeCloseTo(lastCovered.y + lastCovered.height, 0);

  await page.keyboard.press('ArrowLeft');
  await expect(owner).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(afterSpan).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(owner).toBeFocused();

  await page.getByRole('button', { name: 'Show rows 19–24' }).click();
  await expect(owner).toHaveCount(0);
  await expect(grid.locator('tbody tr[data-row-key]')).toHaveCount(6);
  await expect(cell('191').locator('..')).toHaveAttribute('aria-rowindex', '20');
  await expect(grid).toHaveAttribute('aria-rowcount', '25');

  await page.getByRole('button', { name: 'Show rows 11–16' }).click();
  await expect(owner).toHaveCount(1);
  await expect(grid.locator('tbody tr[data-row-key]')).toHaveCount(8);
});
