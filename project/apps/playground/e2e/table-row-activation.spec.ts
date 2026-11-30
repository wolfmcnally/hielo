import { expect, test } from '@playwright/test';

const FIRST = 'objects/report-001.csv';
const SECOND = 'objects/export-002.json';

test('a native table can activate rows without a selection or menu', async ({ page }) => {
  await page.goto('/?row-activation=only#/table');
  const table = page.getByRole('table', { name: 'Objects' });
  const row = table.locator('tr[data-row-key="objects/report-001.csv"]');
  const result = page.getByTestId('row-activation-result');
  const inspect = row.getByRole('button', { name: 'Inspect report-001.csv' });
  await expect(row.getByRole('checkbox')).toHaveCount(0);
  await expect(row.getByRole('button', { name: 'Actions for report-001.csv' })).toHaveCount(0);

  await row.getByRole('rowheader', { name: 'report-001.csv' }).click();
  await expect(result).toHaveText(`1 · ${FIRST}`);
  await inspect.focus();
  await page.keyboard.press('Space');
  await expect(result).toHaveText(`2 · ${FIRST}`);
  await inspect.click();
  await expect(result).toHaveText(`3 · ${FIRST}`);
});

test('row activation coexists with controls and the editable grid keyboard model', async ({
  page,
}) => {
  await page.goto('/?row-activation=on#/table');
  await page.getByRole('checkbox', { name: 'Editable names' }).check();
  const grid = page.getByRole('grid', { name: 'Objects' });
  const row = grid.locator('tr[data-row-key="objects/report-001.csv"]');
  const result = page.getByTestId('row-activation-result');
  const selection = row.getByRole('checkbox', { name: 'Select report-001.csv' });

  await row.locator('[data-column-key="modified"]').click();
  await expect(result).toHaveText(`1 · ${FIRST}`);
  await expect(selection).not.toBeChecked();

  await row.getByRole('link', { name: 'csv' }).locator('span').click();
  await selection.check();
  await expect(selection).toBeChecked();
  await row.getByRole('button', { name: 'Actions for report-001.csv' }).click();
  await page.getByRole('menuitem', { name: 'Download' }).click();
  await expect(page.getByTestId('last-action')).toContainText('"action":"download"');

  await row.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
  const input = row.getByRole('textbox', { name: 'Edit Name of report-001.csv' });
  await input.click();
  await input.fill('renamed.csv');
  await page.keyboard.press('Enter');
  await expect(row.getByRole('rowheader')).toContainText('renamed.csv');
  await expect(result).toHaveText(`1 · ${FIRST}`);

  await row.locator('[data-column-kind="actions"]').focus();
  await page.keyboard.press('Enter');
  await expect(row.getByRole('button', { name: 'Inspect renamed.csv' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(result).toHaveText(`2 · ${FIRST}`);
  await expect(row.getByRole('checkbox', { name: 'Select renamed.csv' })).toBeChecked();
});

test('right-click opens the intended native table row menu independently of selection', async ({
  page,
}) => {
  await page.goto('/?row-activation=on#/table');
  const table = page.getByRole('table', { name: 'Objects' });
  const selected = table.getByRole('checkbox', { name: 'Select report-001.csv' });
  const target = table.locator(`tr[data-row-key="${SECOND}"]`);
  const trigger = target.getByRole('button', { name: 'Actions for export-002.json' });
  const menu = page.getByRole('menu', { name: 'Actions for export-002.json' });

  await selected.check();
  await target.getByRole('rowheader', { name: 'export-002.json' }).click({ button: 'right' });
  await expect(menu.getByRole('menuitem', { name: 'Download' })).toBeFocused();
  await expect(selected).toBeChecked();
  await expect(target.getByRole('checkbox')).not.toBeChecked();
  await expect(page.getByTestId('row-activation-result')).toHaveText('0 · —');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('row context keys preserve selection and restore the exact grid cell', async ({ page }) => {
  await page.goto('/?row-activation=on#/table');
  await page.getByRole('checkbox', { name: 'Editable names' }).check();
  const grid = page.getByRole('grid', { name: 'Objects' });
  const selected = grid.getByRole('checkbox', { name: 'Select report-001.csv' });
  const target = grid.locator(`tr[data-row-key="${SECOND}"]`);
  const cell = target.locator('[data-column-key="modified"]');
  const trigger = target.getByRole('button', { name: 'Actions for export-002.json' });
  const menu = page.getByRole('menu', { name: 'Actions for export-002.json' });
  const download = menu.getByRole('menuitem', { name: 'Download' });
  const activation = page.getByTestId('row-activation-result');

  await selected.check();
  await cell.focus();
  for (const shortcut of ['Shift+F10', 'ContextMenu']) {
    await page.keyboard.press(shortcut);
    await expect(download).toBeFocused();
    await expect(selected).toBeChecked();
    await expect(target.getByRole('checkbox')).not.toBeChecked();
    await expect(activation).toHaveText('0 · —');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(cell).toBeFocused();
  }

  await page.keyboard.press('Shift+F10');
  await download.press('Enter');
  await expect(page.getByTestId('last-action')).toContainText(`"scope":"row","ids":["${SECOND}"]`);
  await expect(selected).toBeChecked();
  await expect(target.getByRole('checkbox')).not.toBeChecked();
  await expect(activation).toHaveText('0 · —');
  await expect(cell).toBeFocused();

  await trigger.click();
  await expect(download).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('a disabled row refuses activation, inline editing and its own actions, with its reason', async ({
  page,
}) => {
  await page.goto('/?row-activation=on#/table');
  await page.getByRole('checkbox', { name: 'Editable names' }).check();
  const grid = page.getByRole('grid', { name: 'Objects' });
  const row = grid.locator('tr[data-row-key="objects/thumbnail-005.png"]');
  const result = page.getByTestId('row-activation-result');
  const idle = await result.textContent();
  const reason = 'Under legal hold';

  // The row's surface and its explicit control both refuse; neither changes the selection.
  await row.locator('[data-column-key="modified"]').click();
  const inspect = row.getByRole('button', { name: 'Inspect thumbnail-005.png' });
  await expect(inspect).toHaveAccessibleDescription(reason);
  // A refused control stays focusable and operable, so the press itself must do nothing.
  await inspect.click({ force: true });
  await expect(result, 'a disabled row was activated').toHaveText(idle!);
  await expect(row.getByRole('checkbox', { name: 'Select thumbnail-005.png' })).not.toBeChecked();

  const edit = row.getByRole('button', { name: 'Edit Name of thumbnail-005.png' });
  await expect(edit).toHaveAccessibleDescription(reason);
  await edit.click({ force: true });
  await expect(row.getByRole('textbox'), 'a disabled row opened an editor').toHaveCount(0);

  await row.getByRole('button', { name: 'Actions for thumbnail-005.png' }).click();
  const download = page.getByRole('menuitem', { name: /Download/ });
  await expect(download).toHaveAttribute('aria-disabled', 'true');
  await expect(download).toContainText(reason);
  await download.click({ force: true });
  await expect(page.getByTestId('last-action')).not.toContainText('thumbnail-005');
});
