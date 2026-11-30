import { expect, test, type Locator, type Page } from '@playwright/test';
import { axeViolations } from './fixtures';

const table = (page: Page) => page.getByRole('grid', { name: 'Nested column assets' });
const leaf = (grid: Locator, id: string) => grid.locator(`thead th[data-column-key="${id}"]`);
const firstRow = (grid: Locator) => grid.locator('tbody tr[data-row-key]').first();
const dataCell = (row: Locator, id: string) => row.locator(`[data-column-key="${id}"]`);
const leafOrder = (grid: Locator) =>
  firstRow(grid)
    .locator('[data-column-key]')
    .evaluateAll((headers) => headers.map((header) => header.getAttribute('data-column-key')));

// Resolve each HTML header reference without assuming the generated ID format.
const headerChain = (cell: Locator) =>
  cell.evaluate((element) => {
    const table = element.closest('table');
    const headers = [...(table?.querySelectorAll('th[id]') ?? [])];
    const byId = new Map(headers.map((header) => [header.id, header]));
    if (byId.size !== headers.length) {
      throw new Error('Duplicate table header IDs');
    }
    return (element.getAttribute('headers')?.trim() || '')
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => {
        const header = byId.get(id);
        if (!header) {
          throw new Error(`Missing table header: ${id}`);
        }
        return header.textContent?.trim() ?? '';
      })
      .sort();
  });

test.beforeEach(async ({ page }) => {
  await page.goto('/#/table/nested-columns');
  await expect(table(page)).toBeVisible();
});

test('mixed-depth headers keep explicit associations with direct and ungrouped leaves', async ({
  page,
}) => {
  const grid = table(page);
  await expect(grid.locator('thead tr')).toHaveCount(4);
  await expect(
    grid.getByRole('columnheader', { name: 'Asset details', exact: true }),
  ).toHaveAttribute('colspan', '3');
  await expect(grid.getByRole('columnheader', { name: 'Ownership', exact: true })).toHaveAttribute(
    'colspan',
    '2',
  );
  await expect(leaf(grid, 'region')).toHaveAttribute('rowspan', '4');
  await expect(leaf(grid, 'name')).toHaveAttribute('rowspan', '3');
  await expect(leaf(grid, 'owner')).toHaveAttribute('rowspan', '2');
  await expect(leaf(grid, 'speed')).not.toHaveAttribute('rowspan');
  await expect(grid.locator('thead th[data-column-kind="select"]')).toHaveAttribute('rowspan', '4');
  await expect(grid.locator('thead th[data-column-kind="actions"]')).toHaveAttribute(
    'rowspan',
    '4',
  );
  await expect(grid.locator('thead th[data-column-kind^="group-gap:"]')).toHaveCount(0);
  const row = firstRow(grid);
  await expect
    .poll(() => headerChain(dataCell(row, 'owner')))
    .toEqual(['Asset 1', 'Asset details', 'Owner', 'Ownership']);
  await expect.poll(() => headerChain(dataCell(row, 'name'))).toEqual(['Asset details', 'Name']);
  await expect
    .poll(() => headerChain(dataCell(row, 'speed')))
    .toEqual(['Asset 1', 'Network', 'Protocols', 'Speed', 'Transfer']);
  await expect
    .poll(() => headerChain(dataCell(row, 'bytes')))
    .toEqual(['Asset 1', 'Bytes', 'Transfer']);
  await expect.poll(() => headerChain(dataCell(row, 'region'))).toEqual(['Asset 1', 'Region']);
  expect(await axeViolations(page)).toEqual([]);
  await leaf(grid, 'speed').focus();
  for (const name of ['Protocols', 'Network', 'Transfer']) {
    await page.keyboard.press('ArrowUp');
    await expect(grid.getByRole('columnheader', { name, exact: true })).toBeFocused();
  }
  for (const name of ['Network', 'Protocols']) {
    await page.keyboard.press('ArrowDown');
    await expect(grid.getByRole('columnheader', { name, exact: true })).toBeFocused();
  }
  await page.keyboard.press('ArrowDown');
  await expect(leaf(grid, 'speed')).toBeFocused();
  await leaf(grid, 'region').focus();
  await page.keyboard.press('ArrowDown');
  await expect(dataCell(row, 'region')).toBeFocused();
});

test('visibility and flat ordering persist, pruning an empty branch and moving across an intact group', async ({
  page,
}) => {
  const grid = table(page);
  await page.getByRole('button', { name: 'Preferences' }).click();
  const preferences = page.getByRole('dialog', { name: 'Preferences' });
  await preferences.getByRole('checkbox', { name: 'Checksum' }).uncheck();
  await preferences.getByRole('button', { name: 'Move Region up' }).click();
  await preferences.getByRole('radio', { name: 'Compact' }).check();
  await preferences.getByRole('button', { name: 'Confirm' }).click();

  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('hielo-playground-nested-columns') ?? 'null'),
  );
  expect(saved).toMatchObject({ version: 1, density: 'compact' });
  expect(
    saved.columns.map(({ id, visible }: { id: string; visible: boolean }) => [id, visible]),
  ).toEqual([
    ['name', true],
    ['owner', true],
    ['team', true],
    ['region', true],
    ['speed', true],
    ['bytes', true],
    ['checksum', false],
  ]);

  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
    }
    await expect
      .poll(() => leafOrder(grid))
      .toEqual(['name', 'owner', 'team', 'region', 'speed', 'bytes']);
    await expect(grid.getByRole('columnheader', { name: 'Audit', exact: true })).toHaveCount(0);
    const transfer = grid.getByRole('columnheader', { name: 'Transfer', exact: true });
    await expect(transfer).toHaveCount(1);
    await expect(transfer).toHaveAttribute('colspan', '2');
    await expect(transfer).toHaveAttribute('id', /.+/);
    await expect
      .poll(() => headerChain(dataCell(firstRow(grid), 'bytes')))
      .toEqual(['Asset 1', 'Bytes', 'Transfer']);
    await expect
      .poll(() => headerChain(dataCell(firstRow(grid), 'speed')))
      .toEqual(['Asset 1', 'Network', 'Protocols', 'Speed', 'Transfer']);
  }
});

test('sticky leaves stay aligned and virtual navigation counts every header level', async ({
  page,
}) => {
  const grid = table(page);
  const region = page.getByRole('region', { name: 'Nested column assets' });
  const head = leaf(grid, 'name');
  const row = firstRow(grid);
  const cell = dataCell(row, 'name');
  await expect(grid).toHaveAttribute('aria-rowcount', '94');
  await expect(row).toHaveAttribute('aria-rowindex', '5');
  const firstLeft = (await head.boundingBox())!.x;
  await region.evaluate((element) => {
    element.scrollLeft = 240;
  });
  await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await expect.poll(async () => (await head.boundingBox())!.x - firstLeft).toBeCloseTo(0, 0);
  await expect
    .poll(async () => (await head.boundingBox())!.x - (await cell.boundingBox())!.x)
    .toBeCloseTo(0, 0);
  const speed = leaf(grid, 'speed');
  const speedCell = dataCell(row, 'speed');
  const actions = grid.locator('thead th[data-column-kind="actions"]');
  await speedCell.focus();
  await region.evaluate((scroller) => {
    const speed = scroller.querySelector('thead th[data-column-key="speed"]')!;
    const name = scroller.querySelector('thead th[data-column-key="name"]')!;
    scroller.scrollLeft +=
      speed.getBoundingClientRect().left - name.getBoundingClientRect().right + 50;
  });
  await expect
    .poll(
      async () =>
        (await speed.boundingBox())!.x -
        (await head.boundingBox())!.x -
        (await head.boundingBox())!.width,
    )
    .toBeLessThan(-10);
  await page.keyboard.press('ArrowUp');
  await expect(speed).toBeFocused();
  await expect
    .poll(async () => {
      const pinned = (await head.boundingBox())!;
      const focus = (await speed.boundingBox())!;
      const trailing = (await actions.boundingBox())!;
      return Math.max(pinned.x + pinned.width - focus.x, focus.x + focus.width - trailing.x);
    })
    .toBeLessThan(1);

  await cell.click();
  await page.keyboard.press('Control+End');
  await expect
    .poll(() =>
      page.evaluate(() => document.activeElement?.closest('tr')?.getAttribute('aria-rowindex')),
    )
    .toBe('94');
  await expect.poll(() => grid.locator('tbody tr[data-row-key]').count()).toBeLessThan(90);
  await page.keyboard.press('Control+Home');
  await expect
    .poll(() => page.evaluate(() => document.activeElement?.closest('thead') !== null))
    .toBe(true);
});

test('a generated spanning header retains sort, resize, selection and action controls', async ({
  page,
}) => {
  const grid = table(page);
  const name = leaf(grid, 'name');
  const sort = name.getByRole('button', { name: 'Name', exact: true });
  const resize = name.getByRole('separator', { name: 'Resize Name' });
  await name.focus();
  await page.keyboard.press('Enter');
  await expect(sort).toBeFocused();
  await page.keyboard.press('Space');
  await expect(name).toHaveAttribute('aria-sort', 'ascending');
  await expect(sort).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(resize).toBeFocused();
  const before = Number(await resize.getAttribute('aria-valuenow'));
  await page.keyboard.press('ArrowRight');
  await expect
    .poll(async () => Number(await resize.getAttribute('aria-valuenow')))
    .toBeGreaterThan(before);
  await expect(resize).toBeFocused();

  const select = grid.getByRole('checkbox', { name: 'Select all on this page' });
  const selectHeader = grid.locator('thead th[data-column-kind="select"]');
  await selectHeader.focus();
  await page.keyboard.press('Enter');
  await expect(select).toBeFocused();
  await page.keyboard.press('Space');
  await expect(select).toBeChecked();
  const rowAction = firstRow(grid).getByRole('button', { name: /Actions for/ });
  await rowAction.click();
  await expect(page.getByRole('menuitem', { name: 'Inspect' })).toBeVisible();
});
