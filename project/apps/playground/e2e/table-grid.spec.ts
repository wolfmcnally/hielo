import { expect, test, type Page } from '@playwright/test';
import { expectFocus, focused, openTable, pressTab } from './fixtures';

// The active cell, as "row / column": a resource or column id, or #kind for the table's own.
const cell = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const target = element.closest('td, th') as HTMLElement | null;
    return target === null
      ? 'outside'
      : `${target.parentElement!.dataset['rowKey'] ?? `#${target.parentElement!.dataset['rowKind']}`} / ${target.dataset['columnKey'] ?? `#${target.dataset['columnKind']}`}${target === element ? '' : ' (content)'}`;
  });

test.describe('grid', () => {
  test.beforeEach(async ({ page }) => {
    await openTable(page);
    await page.getByRole('checkbox', { name: 'Editable names' }).check();
    await expect(page.getByRole('grid', { name: 'Objects' })).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search Objects' }).focus();
  });

  async function enterGrid(page: Page) {
    // Toolbar controls follow the search box; Tab until focus enters the grid.
    for (let i = 0; i < 12 && (await cell(page)) === 'outside'; i += 1) {
      await pressTab(page);
    }
  }

  test('the grid is one tab stop, and arrows, Home, End, Ctrl corners and Page keys move', async ({
    page,
  }) => {
    await enterGrid(page);
    expect(await cell(page)).toBe('#header / #select');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    expect(await cell(page)).toBe('objects/report-001.csv / name');
    await page.keyboard.press('End');
    expect(await cell(page)).toBe('objects/report-001.csv / #actions');
    await page.keyboard.press('Home');
    expect(await cell(page)).toBe('objects/report-001.csv / #select');
    await page.keyboard.press('PageDown');
    expect(await cell(page)).toBe('objects/thumbnail-011.csv / #select');
    await page.keyboard.press('PageUp');
    expect(await cell(page)).toBe('objects/report-001.csv / #select');
    await page.keyboard.press('PageDown');
    await page.keyboard.press('Control+End');
    expect(await cell(page)).toBe('objects/export-020.png / #actions');
    await page.keyboard.press('Control+Home');
    expect(await cell(page)).toBe('#header / #select');
    await pressTab(page);
    expect(await cell(page)).toBe('outside');
  });

  test('a header cell holds sort and resize: Enter enters, Tab moves, arrows resize, Escape leaves', async ({
    page,
  }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowRight');
    expect(await cell(page)).toBe('#header / name');
    await page.keyboard.press('Enter');
    expect(await focused(page)).toMatch(/^button:Name/);
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('separator:Resize Name');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('separator', { name: 'Resize Name' })).toHaveAttribute(
      'aria-valuenow',
      '250',
    );
    expect(await cell(page)).toBe('#header / name (content)');
    await page.keyboard.press('Tab');
    expect(await focused(page)).toMatch(/^button:Name/);
    await page.keyboard.press('Escape');
    expect(await cell(page)).toBe('#header / name');
  });

  test('Enter on an editable cell edits; Tab moves among the editor controls', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('textbox', { name: 'Edit Name of report-001.csv' })).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('button:Save Name of report-001.csv');
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('button:Cancel editing Name of report-001.csv');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: 'Edit Name of report-001.csv' })).toBeFocused();
  });

  test("a row menu's Escape closes the menu, not the cell's content mode", async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menu', { name: 'Actions for report-001.csv' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toBeHidden();
    await expectFocus(page, 'button:Actions for report-001.csv');
  });

  test('focus falls back to the same position when its row goes', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    expect(await cell(page)).toBe('objects/export-002.json / name');
    await page
      .locator('tr[data-row-key="objects/export-002.json"]')
      .evaluate((row) => row.remove());
    await expect.poll(() => cell(page)).toBe('objects/events-003.log / name');
  });

  test('focus falls back to where its row was last seen after rows moved', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    expect(await cell(page)).toBe('objects/export-002.json / name');
    const active = page.locator('tr[data-row-key="objects/export-002.json"]');
    const next = await active.evaluate(
      (row) => (row.nextElementSibling as HTMLElement).dataset['rowKey'],
    );
    // The first row moves to the end (as a re-sort would), so the active row moves up one;
    // then the active row goes, and focus lands at its new place, on the row that followed it.
    await page
      .locator('tbody > tr')
      .first()
      .evaluate((row) => row.parentElement!.append(row));
    await expect.poll(() => cell(page)).toBe('objects/export-002.json / name');
    await active.evaluate((row) => row.remove());
    await expect
      .poll(() => cell(page), { message: 'focus did not land where its row was last seen' })
      .toBe(`${next} / name`);
  });

  test('F2 on an editable cell edits', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('F2');
    await expect(page.getByRole('textbox', { name: 'Edit Name of report-001.csv' })).toBeFocused();
  });

  test('focus follows a real page change to the same position', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    expect(await cell(page)).toBe('objects/export-002.json / name');
    // The page changes while focus stays in the grid.
    await page
      .getByRole('navigation', { name: 'Objects pages' })
      .getByRole('button', { name: 'Page 2' })
      .evaluate((button) => (button as HTMLButtonElement).click());
    await expect.poll(() => cell(page)).toBe('objects/snapshot-022.json / name');
  });

  test('a blurred grid is not refocused by a later data change', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    expect(await cell(page)).toBe('objects/report-001.csv / #select');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    // Sorting moves the rows without moving focus.
    await page
      .locator('th[data-column-key="size"] button')
      .evaluate((button) => (button as HTMLButtonElement).click());
    await expect(page.locator('th[data-column-key="size"]')).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await page.waitForTimeout(100);
    expect(await cell(page)).toBe('outside');
  });

  test('Tab or Shift+Tab from an open row menu closes it and stays in the cell', async ({
    page,
  }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu', { name: 'Actions for report-001.csv' });
    // Hielo's grid handles Tab and Shift+Tab in a cell's content, an open menu included.
    for (const key of ['Tab', 'Shift+Tab']) {
      await page.keyboard.press('ArrowDown');
      await expect(menu).toBeVisible();
      await page.keyboard.press(key);
      await expect(menu).toBeHidden();
      await expectFocus(page, 'button:Actions for report-001.csv');
    }
  });

  test('turning the grid off restores native Tab order', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.getByRole('checkbox', { name: 'Editable names' }).uncheck();
    await expect(page.getByRole('table', { name: 'Objects' })).toBeVisible();
    // No cell, and no control the grid managed, keeps a tabindex the grid wrote.
    expect(
      await page
        .locator(
          'td[tabindex], th[tabindex], input.hielo-selection[tabindex], .hielo-table__sort[tabindex]',
        )
        .count(),
    ).toBe(0);
    await page.getByRole('checkbox', { name: 'Select all on this page' }).focus();
    await pressTab(page);
    expect(await focused(page)).toMatch(/^button:Name/);
  });

  test('focus is not taken back after the user leaves the grid', async ({ page }) => {
    await enterGrid(page);
    await page.keyboard.press('ArrowDown');
    await page.getByRole('button', { name: 'Preferences' }).focus();
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.locator('tr[data-row-key="objects/report-001.csv"]').evaluate((row) => row.remove());
    await page.waitForTimeout(100);
    expect(await cell(page)).toBe('outside');
  });
});

test('a native table keeps ordinary Tab order through its controls', async ({ page }) => {
  await openTable(page);
  await page.getByRole('checkbox', { name: 'Select all on this page' }).focus();
  await pressTab(page);
  expect(await focused(page)).toMatch(/^button:Name/);
  await pressTab(page);
  expect(await focused(page)).toBe('separator:Resize Name');
});
