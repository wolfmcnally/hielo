import { expect, test, type Locator, type Page } from '@playwright/test';
import { focused, openCustomTable, pressTab, rowNames } from './fixtures';

// The focused cell, as "row / column": a resource or column id, or #kind for a structural one.
const cell = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLElement;
    const target = element.closest('td, th') as HTMLElement | null;
    return target === null
      ? 'outside'
      : `${target.parentElement!.dataset['rowKey'] ?? `#${target.parentElement!.dataset['rowKind']}`} / ${target.dataset['columnKey'] ?? `#${target.dataset['columnKind']}`}${target === element ? '' : ' (content)'}`;
  });

const FIRST = 'objects/report-001.csv';
const LAST = 'objects/snapshot-010.png';

test.describe('a table composed from the primitives', () => {
  test('as a native table, cell content is in tab order and the controller owns sort and selection', async ({
    page,
  }) => {
    await openCustomTable(page);
    await page.getByRole('radio', { name: 'Native table' }).focus();
    await pressTab(page);
    expect(await focused(page)).toBe('button:Name');
    await pressTab(page);
    expect(await focused(page)).toBe('button:Type');
    await pressTab(page);
    expect(await focused(page)).toBe('button:Size');
    await pressTab(page);
    await expect(page.getByRole('checkbox', { name: 'Select report-001.csv' })).toBeFocused();

    // A locked object cannot be selected.
    await expect(page.getByRole('checkbox', { name: 'Select thumbnail-005.png' })).toBeDisabled();

    // Sorting by Name reorders the rows; Size then takes aria-sort from Name.
    const before = await rowNames(page);
    await page.getByRole('button', { name: 'Name' }).press('Enter');
    await expect(page.getByRole('columnheader', { name: 'Name' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    const sorted = await rowNames(page);
    expect(sorted).not.toEqual(before);
    expect(sorted).toEqual([...sorted].sort());
    await page.getByRole('button', { name: 'Size' }).press('Enter');
    await expect(page.getByRole('columnheader', { name: 'Size' })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
    await expect(page.getByRole('columnheader', { name: 'Name' })).not.toHaveAttribute('aria-sort');
    // Selection is the controller's: the checkbox, the row's class and its look change together.
    const firstName = (await rowNames(page))[0]!;
    const row = page.locator('tbody tr[data-row-key]').first();
    const unselected = await row.evaluate((element) => getComputedStyle(element).backgroundColor);
    const box = page.getByRole('checkbox', { name: `Select ${firstName}` });
    await box.press('Space');
    await expect(box).toBeChecked();
    await expect(row).toHaveClass(/hielo-table__row--selected/);
    await expect
      .poll(() => row.evaluate((element) => getComputedStyle(element).backgroundColor))
      .not.toBe(unselected);
    await expect(row).not.toHaveAttribute('aria-selected');
  });

  test("each page states its rows' places in the whole set, as a native table and as a grid", async ({
    page,
  }) => {
    // A client update check: the root counts all 40 objects and the header row, and each row's
    // position follows the page shown and survives switching between the two modes.
    await openCustomTable(page);
    const table = page.getByRole('table', { name: 'Custom objects' });
    const positions = async () =>
      Promise.all(
        [
          table.locator('thead tr'),
          table.locator('tbody tr').first(),
          table.locator('tbody tr').last(),
        ].map((row) => row.getAttribute('aria-rowindex')),
      );
    await expect(table).toHaveAttribute('aria-rowcount', '41');
    await expect.poll(positions).toEqual(['1', '2', '11']);
    const columnIndices = async (row: Locator) =>
      Promise.all(
        (await row.locator('[data-column-key], [data-column-kind="select"]').all()).map((cell) =>
          cell.getAttribute('aria-colindex'),
        ),
      );
    const columnPositions = async (root: Locator) => ({
      count: await root.getAttribute('aria-colcount'),
      head: await columnIndices(root.locator('thead tr[data-row-kind="header"]')),
      body: await columnIndices(root.locator('tbody tr[data-row-key]').first()),
    });
    const nativeColumns = {
      count: '7',
      head: ['1', '2', '4', '7'],
      body: ['1', '2', '4', '7'],
    };
    await expect
      .poll(() => columnPositions(table), 'native whole-set column positions')
      .toEqual(nativeColumns);
    await page
      .getByRole('navigation', { name: 'Custom objects pages' })
      .getByRole('button', { name: 'Page 2', exact: true })
      .click();
    await expect.poll(positions, 'page 2 positions').toEqual(['1', '12', '21']);
    await expect(table).toHaveAttribute('aria-rowcount', '41');

    await page.getByRole('radio', { name: 'Grid' }).check();
    const grid = page.getByRole('grid', { name: 'Custom objects' });
    await expect(grid).toHaveAttribute('aria-rowcount', '41');
    const first = grid.locator('tbody tr').first();
    await expect(first).toHaveAttribute('role', 'row');
    await expect(first).toHaveAttribute('aria-rowindex', '12');
    await expect
      .poll(() => columnPositions(grid), 'grid physical count and omitted column indices')
      .toEqual({
        count: '4',
        head: [null, null, null, null],
        body: [null, null, null, null],
      });

    await page.getByRole('radio', { name: 'Native table' }).check();
    await expect
      .poll(() => columnPositions(table), 'restored native column positions')
      .toEqual(nativeColumns);
  });

  test('as a grid, it has the full grid keyboard model', async ({ page }) => {
    await openCustomTable(page, { mode: 'grid' });
    await page.getByRole('radio', { name: 'Grid' }).focus();
    await pressTab(page);
    expect(await cell(page)).toBe('#header / #select');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    expect(await cell(page)).toBe(`${FIRST} / name`);
    await page.keyboard.press('End');
    expect(await cell(page)).toBe(`${FIRST} / size`);
    await page.keyboard.press('Home');
    expect(await cell(page)).toBe(`${FIRST} / #select`);
    await page.keyboard.press('PageDown');
    expect(await cell(page)).toBe(`${LAST} / #select`);
    await page.keyboard.press('PageUp');
    expect(await cell(page)).toBe('#header / #select');
    await page.keyboard.press('Control+End');
    expect(await cell(page)).toBe(`${LAST} / size`);
    await page.keyboard.press('Control+Home');
    expect(await cell(page)).toBe('#header / #select');

    // Enter moves into a header's content; Escape returns to the cell.
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    expect(await focused(page)).toBe('button:Name');
    await page.keyboard.press('Escape');
    expect(await cell(page)).toBe('#header / name');

    // F2 moves into a body cell's content; Tab stays among its controls; the row reports selection.
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('F2');
    await expect(page.getByRole('checkbox', { name: 'Select report-001.csv' })).toBeFocused();
    await page.keyboard.press('Tab');
    expect(await cell(page)).toBe(`${FIRST} / #select (content)`);
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('checkbox', { name: 'Select report-001.csv' })).toBeFocused();
    await page.keyboard.press('Space');
    await expect(page.locator(`tr[data-row-key="${FIRST}"]`)).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('Escape');
    expect(await cell(page)).toBe(`${FIRST} / #select`);

    // Tab leaves the grid for the next control after it, the pagination.
    await pressTab(page);
    expect(await cell(page)).toBe('outside');
    await expect(
      page.getByRole('navigation', { name: 'Custom objects pages' }).locator(':focus'),
    ).toHaveCount(1);
  });

  test('switching the same root back to a native table restores ordinary tab order', async ({
    page,
  }) => {
    await openCustomTable(page, { mode: 'grid' });
    await page.getByRole('radio', { name: 'Native table' }).check();
    await expect(page.getByRole('table', { name: 'Custom objects' })).toBeVisible();
    await page.getByRole('radio', { name: 'Native table' }).focus();
    await pressTab(page);
    expect(await focused(page)).toBe('button:Name');
    await pressTab(page);
    expect(await focused(page)).toBe('button:Type');
    await pressTab(page);
    await pressTab(page);
    // Body controls are back in ordinary tab order too.
    await expect(page.getByRole('checkbox', { name: 'Select report-001.csv' })).toBeFocused();
  });

  for (const mode of ['native', 'grid'] as const) {
    test(`as a ${mode} table, every second row is shaded and a selected row shows its selection instead`, async ({
      page,
    }) => {
      await openCustomTable(page, { mode });
      const token = (name: string) =>
        page.locator('tbody').evaluate((element, name) => {
          const probe = element.ownerDocument.createElement('span');
          probe.style.background = `var(${name})`;
          element.ownerDocument.body.append(probe);
          const colour = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return colour;
        }, name);
      const stripe = await token('--hielo-color-background');
      const surface = await token('--hielo-color-surface');
      const selection = await token('--hielo-color-surface-hover');
      const rows = page.locator('tbody tr[data-row-key]');
      // The row's own fill, and its sticky name cell's, which the table paints opaque.
      const fills = (index: number) =>
        rows
          .nth(index)
          .evaluate((row) =>
            [row, row.querySelector('th[scope="row"]')!].map(
              (element) => getComputedStyle(element).backgroundColor,
            ),
          );
      const [shadedRow, shadedName] = await fills(1);
      expect(shadedRow, 'the second row has no stripe').toBe(stripe);
      expect(shadedName, 'the sticky name broke the stripe').toBe(stripe);
      expect(await fills(0), 'an unshaded row or its sticky name took the stripe').toEqual([
        'rgba(0, 0, 0, 0)',
        surface,
      ]);
      const box = page.getByRole('checkbox', {
        name: `Select ${(await rowNames(page))[1]}`,
        exact: true,
      });
      await box.check();
      await expect
        .poll(() => fills(1), { message: 'the stripe hid the selection' })
        .toEqual([selection, selection]);
      await box.uncheck();
      await expect
        .poll(() => fills(1), { message: 'deselecting did not restore the stripe' })
        .toEqual([stripe, stripe]);
    });
  }
});
