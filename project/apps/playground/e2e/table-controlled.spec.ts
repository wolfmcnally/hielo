import { expect, test, type Page } from '@playwright/test';
import { expectFocus } from './fixtures';

// A table whose application owns its query, selection and preferences, and accepts, declines
// or applies each proposal late.
async function openControlled(page: Page, owner: 'Accept' | 'Decline' | 'Apply' = 'Accept') {
  await page.goto('/#/table/controlled');
  await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
  await page.getByRole('radio', { name: new RegExp(`^${owner} changes`) }).check();
}
const polite = (page: Page) => page.locator('.hielo-table [aria-live="polite"]').last();
const reported = async (page: Page) =>
  JSON.parse((await page.getByTestId('reported').textContent()) ?? 'null') as {
    pageSize?: number;
    density?: string;
    columns?: { id: string; visible: boolean }[];
  };

test('a declined radio choice leaves the accepted row checked', async ({ page }) => {
  await openControlled(page);
  const first = page.getByRole('radio', { name: 'Select report-001.csv' });
  const second = page.getByRole('radio', { name: 'Select export-002.json' });
  await first.click();
  await expect(first).toBeChecked();
  await page.getByRole('radio', { name: /^Decline changes/ }).check();
  await second.click();
  await expect(first).toBeChecked();
  await expect(second).not.toBeChecked();
});

test('a declined sort is not announced; an accepted one is', async ({ page }) => {
  await openControlled(page);
  await page.getByRole('button', { name: /^Name/ }).click();
  await expect(polite(page)).toHaveText('Sorted by Name, ascending');
  await page.getByRole('radio', { name: /^Decline changes/ }).check();
  await page.getByRole('button', { name: /^Type/ }).click();
  await page.waitForTimeout(300);
  await expect(polite(page)).not.toContainText('Type');
  await expect(page.locator('thead th[data-column-key="name"]')).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
});

test('configured sort menu submits and announces the same ordered keys', async ({ page }) => {
  await openControlled(page);
  const name = page.getByRole('button', { name: /^Name/ });
  await name.press('Enter');
  await page.getByRole('button', { name: 'Page 2', exact: true }).click();
  await expect(page.getByTestId('applied-query')).toContainText(
    '"page":{"kind":"offset","index":2,"size":10}',
  );

  const trigger = page.getByRole('button', { name: 'Add or reverse a sort key' });
  const menu = page.getByRole('menu', { name: 'Add or reverse a sort key' });
  const size = menu.getByRole('menuitem', { name: 'Size', exact: true });
  await trigger.press('ArrowDown');
  await expect(menu.getByRole('menuitem')).toHaveText(['Name', 'Type', 'Size']);
  await page.keyboard.press('End');
  await expect(size).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();

  const submitted = page.getByTestId('submitted-query');
  const applied = page.getByTestId('applied-query');
  const keys = [
    { columnId: 'name', direction: 'asc' },
    { columnId: 'size "in bytes"', direction: 'asc' },
  ];
  const sortText = (rules: readonly { columnId: string; direction: string }[]) =>
    `"sort":${JSON.stringify(rules)}`;
  await expect(submitted).toContainText(sortText(keys));
  await expect(applied).toHaveText((await submitted.textContent()) ?? '');
  await expect(applied).toContainText('"page":{"kind":"offset","index":1,"size":10}');
  await expect(polite(page)).toHaveText('Sorted by Name, ascending, then Size, ascending');

  const grid = page.getByRole('grid', { name: 'Controlled objects' });
  await expect(grid).toHaveAccessibleDescription('Sorted by Name, ascending, then Size, ascending');
  await expect(grid.locator('th[aria-sort]')).toHaveAttribute('data-column-key', 'name');

  await trigger.press('ArrowDown');
  await size.click();
  const reversed = [keys[0]!, { ...keys[1]!, direction: 'desc' }];
  await expect(submitted).toContainText(sortText(reversed));
  await expect(polite(page)).toHaveText('Sorted by Name, ascending, then Size, descending');

  await page.getByRole('radio', { name: /^Decline changes/ }).check();
  await trigger.press('ArrowDown');
  await menu.getByRole('menuitem', { name: 'Type', exact: true }).click();
  await expect(submitted).toContainText(
    sortText([...reversed, { columnId: 'type', direction: 'asc' }]),
  );
  await expect(applied).toContainText(sortText(reversed));
  await expect(polite(page)).toHaveText('Sorted by Name, ascending, then Size, descending');
});

test('Confirm reports one consistent proposal to slow and declining owners', async ({ page }) => {
  await openControlled(page, 'Apply');
  await page.getByRole('button', { name: 'Preferences' }).click();
  const dialog = page.getByRole('dialog', { name: 'Preferences' });
  await dialog.getByRole('radio', { name: '20 resources' }).check();
  await dialog.getByRole('radio', { name: 'Compact' }).check();
  await dialog.getByRole('checkbox', { name: 'Type' }).uncheck();
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  // The query takes the new size before the preferences arrive; its report keeps the
  // columns and density just proposed.
  await expect(page.locator('tbody tr[data-row-key]')).toHaveCount(20);
  await expect.poll(async () => (await reported(page)).pageSize).toBe(20);
  const late = await reported(page);
  expect([late.density, late.columns?.find((c) => c.id === 'type')?.visible]).toEqual([
    'compact',
    false,
  ]);

  await page.getByRole('radio', { name: /^Decline changes/ }).check();
  await page.getByRole('button', { name: 'Preferences' }).click();
  await dialog.getByRole('radio', { name: '10 resources' }).check();
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await page.waitForTimeout(300);
  // The size never applied, so it is never reported.
  expect((await reported(page)).pageSize).toBe(20);
});

test('the search box keeps newer typing over a late answer, and shows the applied text when declined', async ({
  page,
}) => {
  // The owner answers on a timer this test controls.
  await page.clock.install();
  await openControlled(page, 'Apply');
  // Paused: no answer arrives except when the test advances the clock.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10);
  const box = page.getByRole('searchbox', { name: 'Search Controlled objects' });
  await box.press('r');
  await page.clock.runFor(100);
  await box.press('e');
  await page.clock.runFor(100);
  // "r" is applied now; the box keeps the newer "re".
  await expect(page.getByTestId('applied-query')).toContainText('"text":"r"');
  await expect(box).toHaveValue('re');
  await page.clock.runFor(100);
  await expect(page.getByTestId('applied-query')).toContainText('"text":"re"');
  await expect(box).toHaveValue('re');
  await page.getByRole('radio', { name: /^Decline changes/ }).check();
  await box.fill('report');
  await expect(box).toHaveValue('report');
  await box.blur();
  await expect(box).toHaveValue('re');
});

test('an active filter shows with Clear filters although the table declares none', async ({
  page,
}) => {
  await openControlled(page);
  await page.getByRole('button', { name: 'Apply a custom filter' }).click();
  await expect(page.getByRole('list', { name: 'Filters' })).toHaveText(/Custom filter/);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('list', { name: 'Filters' })).toHaveCount(0);
});

test('a column id with a space and quotes keeps its sort description and move focus', async ({
  page,
}) => {
  await openControlled(page);
  await page.getByRole('button', { name: /^Name/ }).click();
  await page.getByRole('button', { name: /^Size/ }).click({ modifiers: ['Shift'] });
  await expect(page.getByRole('button', { name: /^Size/ })).toHaveAccessibleDescription(
    'Sort 2, ascending',
  );
  await page.getByRole('button', { name: 'Preferences' }).click();
  // Both directions: whichever node the list moves, focus stays on the pressed button.
  await page.getByRole('button', { name: 'Move Size up' }).click();
  await expectFocus(page, 'button:Move Size up');
  await page.getByRole('button', { name: 'Move Size down' }).click();
  await expectFocus(page, 'button:Move Size down');
});

test('grid cell controls follow their own focusability, also when enabled in place', async ({
  page,
}) => {
  await openControlled(page);
  const cell = page.locator(
    'tbody tr[data-row-key="objects/report-001.csv"] td[data-column-key="tags"]',
  );
  await cell.focus();
  await page.keyboard.press('Enter');
  // The tabindex widget is a control; the hidden button and the disabled Pin are not.
  await expect(cell.locator('.tag')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(cell.locator('.tag')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(cell).toBeFocused();
  await page.getByRole('checkbox', { name: 'Enable pins' }).check();
  // Enabled in place, outside the active cell, a Pin is no tab stop of its own.
  await expect(page.locator('tbody .pin').first()).toBeEnabled();
  await expect
    .poll(() =>
      page
        .locator('tbody .pin')
        .evaluateAll((pins) => pins.every((pin) => pin.getAttribute('tabindex') === '-1')),
    )
    .toBe(true);
});

test('a declined join or clear changes neither the filter nor the join the next token uses', async ({
  page,
}) => {
  await openControlled(page);
  await page.getByRole('checkbox', { name: 'Declare a Type filter' }).check();
  const input = page.getByRole('combobox', { name: 'Filter Controlled objects' });
  for (const phrase of ['Type = csv', 'Type = png']) {
    await input.fill(phrase);
    await input.press('Enter');
  }
  const join = page.getByRole('combobox', { name: /^Join before/ });
  await join.selectOption('or');
  await expect(page.getByTestId('applied-query')).toContainText('"kind":"or"');
  await page.getByRole('radio', { name: /^Decline changes/ }).check();
  await join.selectOption('and');
  await expect(join, 'the select kept a declined join').toHaveValue('or');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByTestId('applied-query')).toContainText('"kind":"or"');
  await page.getByRole('radio', { name: /^Accept changes/ }).check();
  await page.getByRole('button', { name: 'Remove filter Type is png' }).click();
  await input.fill('Type = json');
  await input.press('Enter');
  await expect(
    page.getByTestId('applied-query'),
    'a declined proposal changed the join of a later filter',
  ).toContainText('"kind":"or"');
});
