import { expect, test, type Page } from '@playwright/test';

import { openTable } from './fixtures';

const box = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    });
// The region's content box: where sticky cells sit, inside its border and scroll bar.
const content = (page: Page) =>
  page.locator('.hielo-table__region').evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const left = rect.left + element.clientLeft;
    return {
      top: rect.top + element.clientTop,
      left,
      right: left + element.clientWidth,
      scrollLeft: element.scrollLeft,
      maxScrollLeft: element.scrollWidth - element.clientWidth,
    };
  });

async function openSticky(page: Page, grid = false) {
  await openTable(page);
  await page.getByRole('checkbox', { name: 'Sticky header and columns' }).check();
  if (grid) {
    await page.getByRole('checkbox', { name: 'Editable names' }).check();
  }
  await expect(page.locator('thead th[scope="colgroup"]').first()).toBeVisible();
}

test.describe('sticky regions and grouped headers', () => {
  test('the header and the pinned columns stay in place while the region scrolls both ways', async ({
    page,
  }) => {
    await openSticky(page);
    const region = page.locator('.hielo-table__region');
    const sizeBefore = await box(page, 'tbody tr[data-row-key] [data-column-key="size"]');
    // A position part-way along, so the actions column is not at the end by itself.
    await region.evaluate((element) => {
      element.scrollTop = 300;
      element.scrollLeft = 60;
    });
    await page.waitForTimeout(100);
    const view = await content(page);
    expect(view.maxScrollLeft, 'the table does not scroll sideways far enough').toBeGreaterThan(
      200,
    );
    expect(view.scrollLeft).toBe(60);
    const head = await box(page, 'thead');
    expect(Math.abs(head.top - view.top), 'the header scrolled away').toBeLessThan(2);
    const select = await box(page, 'tbody tr[data-row-key] [data-column-kind="select"]');
    const name = await box(page, 'tbody tr[data-row-key] [data-column-key="name"]');
    const type = await box(page, 'tbody tr[data-row-key] [data-column-key="type"]');
    const actions = await box(page, 'tbody tr[data-row-key] [data-column-kind="actions"]');
    const size = await box(page, 'tbody tr[data-row-key] [data-column-key="size"]');
    expect(Math.abs(select.left - view.left), 'the selection column scrolled away').toBeLessThan(2);
    expect(
      Math.abs(name.left - select.right) + Math.abs(type.left - name.right),
      'the pinned columns do not sit side by side',
    ).toBeLessThan(3);
    expect(
      Math.abs(actions.right - view.right),
      'the actions column is not pinned to the end',
    ).toBeLessThan(2);
    expect(
      Math.abs(sizeBefore.left - size.left - 60),
      'an ordinary column did not scroll',
    ).toBeLessThan(2);
    // Semantics are unchanged: a row header and column headers.
    await expect(page.locator('tbody tr[data-row-key] th[scope="row"]').first()).toBeVisible();
    await expect(page.locator('thead th[scope="col"]').first()).toBeVisible();
  });

  test('a header offset applies only when sticky and reserves room above the rows', async ({
    page,
  }) => {
    await openTable(page);
    await page.getByRole('checkbox', { name: 'Inset sticky header' }).check();
    await expect(page.locator('thead')).toHaveCSS('position', 'static');
    await expect(page.locator('.hielo-table__region > table')).toHaveCSS('margin-top', '0px');

    await page.getByRole('checkbox', { name: 'Sticky header and columns' }).check();
    const inset = async () => (await box(page, 'thead')).top - (await content(page)).top;
    await expect.poll(inset).toBeCloseTo(24, 0);
    const head = await box(page, 'thead');
    const row = await box(page, 'tbody tr[data-row-key]');
    expect(row.top).toBeGreaterThanOrEqual(head.bottom - 1);

    await page.locator('.hielo-table__region').evaluate((region) => {
      region.scrollTop = 300;
    });
    await expect.poll(inset).toBeCloseTo(24, 0);
  });

  test('resizing a pinned column moves the pinned column after it', async ({ page }) => {
    await openSticky(page);
    const offsetOfType = () =>
      page
        .locator('thead tr:last-child th[data-column-key="type"]')
        .evaluate((cell) => Math.round(parseFloat((cell as HTMLElement).style.insetInlineStart)));
    const widthOf = (selector: string) =>
      page.locator(selector).evaluate((cell) => Math.round(cell.getBoundingClientRect().width));
    const before = await offsetOfType();
    await page.getByRole('separator', { name: 'Resize Name' }).focus();
    for (let step = 0; step < 4; step += 1) {
      await page.keyboard.press('ArrowRight');
    }
    const expected = async () =>
      (await widthOf('thead tr:last-child th[data-column-kind="select"]')) +
      (await widthOf('thead tr:last-child th[data-column-key="name"]'));
    await expect
      .poll(async () => Math.abs((await offsetOfType()) - (await expected())), {
        message: 'a resize left the following pinned offset behind',
      })
      .toBeLessThanOrEqual(1);
    expect(await offsetOfType(), 'the resize did not widen the pinned column').toBeGreaterThan(
      before,
    );
  });

  test('group headers span their columns, and a group stays together in column order', async ({
    page,
  }) => {
    await openSticky(page);
    // Reading state follows Size, though Modified sits between them in the definitions.
    const order = await page
      .locator('thead tr:last-child th[data-column-key]')
      .evaluateAll((cells) => cells.map((cell) => (cell as HTMLElement).dataset['columnKey']));
    expect(order, 'a group is split in the column order').toEqual([
      'name',
      'type',
      'size',
      'readingState',
      'modified',
    ]);
    const groups = page.locator('thead th[scope="colgroup"]');
    await expect(groups).toHaveText(['Object', 'Storage']);
    await expect(groups.nth(0)).toHaveAttribute('colspan', '2');
    await expect(groups.nth(1)).toHaveAttribute('colspan', '2');
    await expect(page.locator('table colgroup')).toHaveCount(5);
  });

  test('keys cross and reach the group row and come back to the same column, and focus clears sticky edges', async ({
    page,
  }) => {
    await openSticky(page, true);
    const grid = page.getByRole('grid', { name: 'Objects' });
    await expect(grid).toHaveAttribute('aria-rowcount', /\d+/);
    const groups = page.locator('thead th[scope="colgroup"]');
    await groups.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(
      groups.nth(1),
      'Right did not leave a group header spanning two columns',
    ).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(groups.nth(0), 'Left did not return to the previous group header').toBeFocused();
    const readingState = page.locator('thead tr:last-child th[data-column-key="readingState"]');
    await readingState.focus();
    await page.keyboard.press('ArrowUp');
    await expect(groups.nth(1)).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(readingState, 'the vertical round trip changed column').toBeFocused();
    // Scroll right, then move from the last pinned cell into the scrolling cell beside it: it
    // is scrolled clear of the pinned columns.
    const region = page.locator('.hielo-table__region');
    await region.evaluate((element) => (element.scrollLeft = 500));
    await page.locator('tbody tr[data-row-key] [data-column-key="type"]').nth(3).focus();
    await page.keyboard.press('ArrowRight');
    const sizeCell = await page.evaluate(() => {
      const cell = document.activeElement!.getBoundingClientRect();
      const pinned = document
        .activeElement!.parentElement!.querySelector('[data-column-key="type"]')!
        .getBoundingClientRect();
      return { left: cell.left, pinnedRight: pinned.right };
    });
    expect(sizeCell.left, 'the focused cell is covered by a pinned column').toBeGreaterThanOrEqual(
      sizeCell.pinnedRight - 1,
    );
    // Scroll down, then move up into a row the sticky header would cover.
    await region.evaluate((element) => (element.scrollTop = 400));
    await page.keyboard.press('ArrowUp');
    const clear = await page.evaluate(() => {
      const cell = document.activeElement!.getBoundingClientRect();
      const head = document.querySelector('thead')!.getBoundingClientRect();
      return cell.top >= head.bottom - 1;
    });
    expect(clear, 'the focused cell is under the sticky header').toBe(true);
  });
});
