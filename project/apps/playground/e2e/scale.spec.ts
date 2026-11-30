import { expect, test, type Page } from '@playwright/test';

import { openScale } from './fixtures';

// The focused element's row: its aria-rowindex, or a tree item's label.
const focusedRowIndex = (page: Page) =>
  page.evaluate(() => document.activeElement?.closest('tr')?.getAttribute('aria-rowindex'));
const focusedLabel = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset['label']);

// Whether the focused element is within the scrolling region and below its header.
const focusedInView = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const region = (element.closest('.hielo-table__region') ??
      element.closest('[role="tree"]')) as HTMLElement;
    const box = element.getBoundingClientRect();
    const view = region.getBoundingClientRect();
    const head = region.querySelector('thead')?.getBoundingClientRect().bottom ?? view.top;
    return box.bottom > Math.max(view.top, head) && box.top < view.bottom;
  });

const renderedRows = (page: Page) =>
  page.locator('tbody > tr:not([data-hielo-spacer]), [role="treeitem"]').count();

test.describe('virtualized flat table', () => {
  test.beforeEach(async ({ page }) => {
    await openScale(page, { fixture: 'flat', view: 'table' });
  });

  test('a row revealed above the window lands below the sticky header', async ({ page }) => {
    await page.locator('tbody tr[data-row-key] th').first().click();
    await page.keyboard.press('Control+End');
    await expect.poll(() => focusedRowIndex(page)).toBe('100001');
    for (let step = 0; step < 24; step += 1) {
      await page.keyboard.press('ArrowUp');
    }
    await expect.poll(() => focusedRowIndex(page)).toBe('99977');
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const row = (document.activeElement as HTMLElement).getBoundingClientRect();
            const head = document.querySelector('thead')!.getBoundingClientRect();
            return row.top >= head.bottom - 1;
          }),
        { message: 'the revealed row is under the sticky header', timeout: 1000 },
      )
      .toBe(true);
  });

  test('virtualized keyboard arrivals clear the inset sticky header', async ({ page }) => {
    const inset = page.getByRole('checkbox', { name: 'Inset sticky header' });
    await inset.check();
    const headerInset = () =>
      page
        .locator('.hielo-table__region')
        .evaluate(
          (region) =>
            region.querySelector('thead')!.getBoundingClientRect().top -
            region.getBoundingClientRect().top -
            region.clientTop,
        );
    await expect.poll(headerInset).toBeCloseTo(40, 0);
    await page.locator('tbody tr[data-row-key] th').first().click();
    await page.keyboard.press('Control+End');
    await expect.poll(() => focusedRowIndex(page)).toBe('100001');
    for (let step = 0; step < 24; step += 1) {
      await page.keyboard.press('ArrowUp');
    }
    await expect.poll(() => focusedRowIndex(page)).toBe('99977');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const cell = document.activeElement!.getBoundingClientRect();
          const head = document.querySelector('thead')!.getBoundingClientRect();
          const viewport = document.querySelector('.hielo-table__region')!.getBoundingClientRect();
          return cell.top >= head.bottom - 1 && cell.bottom <= viewport.bottom + 1;
        }),
      )
      .toBe(true);
    expect(await renderedRows(page)).toBeLessThan(60);

    await inset.uncheck();
    await expect.poll(headerInset).toBeCloseTo(0, 0);
  });

  test('counts every row, renders only a window, and reaches both ends by keyboard', async ({
    page,
  }) => {
    const grid = page.getByRole('grid', { name: 'Objects' });
    await expect(grid).toHaveAttribute('aria-rowcount', '100001');
    expect(await renderedRows(page)).toBeLessThan(60);
    await page.locator('tbody tr[data-row-key] th').first().click();
    await page.keyboard.press('Control+End');
    await expect.poll(() => focusedRowIndex(page)).toBe('100001');
    await expect.poll(() => focusedInView(page), { timeout: 1000 }).toBe(true);
    expect(await renderedRows(page)).toBeLessThan(60);
    await page.keyboard.press('Control+Home');
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.closest('thead') !== null))
      .toBe(true);
  });

  test('keeps moving down past the window, keeping column widths', async ({ page }) => {
    await page.locator('tbody tr[data-row-key] th').first().click();
    const widths = () =>
      page.locator('thead th').evaluateAll((cells) => cells.map((cell) => cell.clientWidth));
    const before = await widths();
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press('PageDown');
    }
    await expect.poll(() => focusedRowIndex(page)).toBe(String(2 + 80));
    await expect.poll(() => focusedInView(page), { timeout: 1000 }).toBe(true);
    expect(await widths()).toEqual(before);
  });

  test('a later key wins over a move still waiting for its row', async ({ page }) => {
    await page.locator('tbody tr[data-row-key] th').first().click();
    // Both keys in one task, so the move to the last row is still waiting for its row to
    // render when the move to the header happens.
    await page.evaluate(() => {
      const cell = document.activeElement!;
      for (const key of ['End', 'Home']) {
        cell.dispatchEvent(new KeyboardEvent('keydown', { key, ctrlKey: true, bubbles: true }));
      }
    });
    await page.waitForTimeout(300);
    expect(
      await page.evaluate(() => document.activeElement?.closest('thead') !== null),
      'a superseded move took focus',
    ).toBe(true);
    expect(
      await page.locator('.hielo-table__region').evaluate((region) => region.scrollTop),
      'a superseded move scrolled the view',
    ).toBe(0);
  });

  test('focus goes to the row now at its place when its row is deleted out of view', async ({
    page,
  }) => {
    await page.locator('tbody tr[data-row-key] th').first().click();
    for (let step = 0; step < 9; step += 1) {
      await page.keyboard.press('PageDown');
    }
    await expect.poll(() => focusedRowIndex(page)).toBe('92');
    const gone = await page.evaluate(
      () => (document.activeElement!.closest('tr') as HTMLElement).dataset['rowKey']!,
    );
    // The view moves back to the top; the focused row stays rendered far below, then goes.
    await page.locator('.hielo-table__region').evaluate((region) => (region.scrollTop = 0));
    await page.waitForTimeout(100);
    await page.evaluate((id) => {
      (window as unknown as { hieloRemoveObject: (id: string) => void }).hieloRemoveObject(id);
    }, gone);
    await expect
      .poll(() => focusedRowIndex(page), { message: 'focus did not go to the row at its place' })
      .toBe('92');
    expect(
      await page.evaluate(
        () => (document.activeElement!.closest('tr') as HTMLElement).dataset['rowKey'],
      ),
    ).not.toBe(gone);
    await expect.poll(() => focusedInView(page), { timeout: 1000 }).toBe(true);
  });
});

test.describe('virtualized trees', () => {
  test('a deep item keeps its ancestors and group around it; typeahead reaches far items', async ({
    page,
  }) => {
    await openScale(page, { fixture: 'wide', view: 'tree' });
    const wide = page.getByRole('treeitem', { name: 'wide', exact: true });
    await wide.click();
    await page.keyboard.press('ArrowRight');
    await expect(wide).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('End');
    await expect.poll(() => focusedLabel(page)).toBe('item-10000');
    await expect.poll(() => focusedInView(page), { timeout: 1000 }).toBe(true);
    // Once the window has left the top, the parent is far above it, yet still rendered,
    // owning the group the item is in.
    await expect(page.locator('[role="treeitem"][data-label="item-00001"]')).toHaveCount(0);
    const owned = await page.evaluate(() => {
      const item = document.activeElement as HTMLElement;
      const group = item.closest('[role="group"]');
      const parent = document.querySelector('[role="treeitem"][data-label="wide"]');
      return group !== null && parent?.getAttribute('aria-owns') === group.id;
    });
    expect(owned, 'a windowed item was rendered outside its parent group').toBe(true);
    // Far from the first window, the item still reports its place in the whole tree.
    const place = (label: string) =>
      page
        .locator(`[role="treeitem"][data-label="${label}"]`)
        .evaluate((item) =>
          ['aria-level', 'aria-posinset', 'aria-setsize'].map((name) => item.getAttribute(name)),
        );
    expect(await place('item-10000'), 'a windowed item reports its place in the window').toEqual([
      '2',
      '10000',
      '10000',
    ]);
    expect(await renderedRows(page)).toBeLessThan(60);
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.type('item-07');
    await expect.poll(() => focusedLabel(page)).toBe('item-07000');
    await expect.poll(() => focusedInView(page), { timeout: 1000 }).toBe(true);
    expect(await place('item-07000'), 'a windowed item reports its place in the window').toEqual([
      '2',
      '7000',
      '10000',
    ]);
  });

  test('Expand all stops at the row limit and says so', async ({ page }) => {
    await openScale(page, { fixture: 'deep', view: 'tree' });
    await page.getByRole('button', { name: 'Expand all' }).click();
    await expect(page.getByTestId('expand-result')).toContainText('stopped by the row limit');
    const rows = Number(
      (await page.getByTestId('expand-result').textContent())?.match(/(\d+) rows/)?.[1],
    );
    expect(rows).toBeGreaterThan(1000);
    expect(rows).toBeLessThanOrEqual(2000);
    expect(await renderedRows(page)).toBeLessThan(80);
    await page.getByRole('button', { name: 'Collapse all' }).click();
    await expect(page.getByRole('treeitem')).toHaveCount(1);
  });

  test('Left in the treegrid reaches a parent outside the window', async ({ page }) => {
    await openScale(page, { fixture: 'deep', view: 'treegrid' });
    // The treegrid lands on a row; focus the first row itself.
    await page.locator('tbody tr[data-row-key="level-1/"]').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await expect(
      page.locator('tbody tr[data-row-key="level-1/a/"]'),
      'focus left the row when it expanded',
    ).toHaveAttribute('aria-expanded', 'true');
    for (let step = 0; step < 10; step += 1) {
      await page.keyboard.press('PageDown');
    }
    await expect.poll(() => focusedRowIndex(page)).not.toBe('4');
    await page.keyboard.press('ArrowLeft');
    await expect
      .poll(() => page.evaluate(() => (document.activeElement as HTMLElement).dataset['rowKey']))
      .toBe('level-1/a/');
    await expect.poll(() => focusedInView(page), { timeout: 1000 }).toBe(true);
  });
});

test.describe('virtualized remote tree', () => {
  test('Expand all starts exactly its listing limit, and Collapse all aborts those listings', async ({
    page,
  }) => {
    await openScale(page, { fixture: 'remote', view: 'tree' });
    // Listings that never settle on their own, so only Collapse all can end them.
    await page.getByLabel('Latency (ms)').fill('600000');
    await page.getByLabel('Listing limit').fill('3');
    await page.getByRole('button', { name: 'Expand all' }).click();
    const log = page.getByRole('list', { name: 'Requests' });
    await expect(log.locator('li[data-outcome="pending"]')).toHaveCount(3);
    await page.getByRole('button', { name: 'Collapse all' }).click();
    await expect(
      log.locator('li[data-outcome="cancelled"]'),
      'Collapse all did not abort the listings',
    ).toHaveCount(3);
    await expect(log.locator('li[data-outcome="pending"]')).toHaveCount(0);
  });
});
