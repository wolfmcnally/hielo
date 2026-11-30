import { expect, test, type Page } from '@playwright/test';
import { chooseAppearance, clickFocusesButtons, expectFocus, openTable } from './fixtures';

const headers = (page: Page) =>
  page
    .locator('thead th[data-column-key]')
    .evaluateAll((cells) => cells.map((cell) => cell.getAttribute('data-column-key')));
// The open dialog, found by its element. Firefox under Playwright 1.65.1 stops the page when the
// role lookup resolves this dialog by its accessible name after a column is picked up by
// keyboard (reproduced 2026-11-24: `getByRole('dialog', { name: 'Preferences' })` right after
// Space on a Reorder handle; CSS locators, `getByRole('dialog')` without a name, and page scripts
// reading every element's computed and pseudo-element styles, visibility and the labelling
// heading all succeed). The dialog's name is proven on its own, when it opens.
const prefs = (page: Page) => page.locator('dialog.hielo-dialog[open]');

test('the preferences dialog is named by its heading', async ({ page }) => {
  await openTable(page);
  await page.getByRole('button', { name: 'Preferences' }).click();
  await expect(page.getByRole('dialog', { name: 'Preferences' })).toBeVisible();
  await expect(prefs(page)).toHaveAccessibleName('Preferences');
});

test('hidden and moved columns, page size and density persist across a reload', async ({
  page,
}) => {
  await openTable(page);
  await page.getByRole('button', { name: 'Preferences' }).click();
  await prefs(page).getByRole('checkbox', { name: 'Type' }).uncheck();
  await prefs(page).getByRole('button', { name: 'Move Reading state up' }).click();
  await expectFocus(page, 'button:Move Reading state up');
  await prefs(page).getByRole('radio', { name: '50 resources' }).check();
  await prefs(page).getByRole('radio', { name: 'Compact' }).check();
  await prefs(page).getByRole('button', { name: 'Confirm' }).click();
  const expected = ['name', 'size', 'readingState', 'modified'];
  expect(await headers(page)).toEqual(expected);
  await expect(page.locator('.hielo-table')).toHaveAttribute('data-hielo-density', 'compact');
  await page.reload();
  await expect(page.locator('tbody tr').first()).toBeVisible();
  expect(await headers(page)).toEqual(expected);
  await expect(page.locator('tbody tr')).toHaveCount(50);
  await expect(page.locator('.hielo-table')).toHaveAttribute('data-hielo-density', 'compact');
});

test('controlled preferences discard abandoned drafts and restore focus after pointer dismissal', async ({
  page,
}) => {
  await page.goto('/#/table/controlled');
  const rows = page.locator('tbody tr[data-row-key]');
  await expect(rows).toHaveCount(10);
  const invoker = page.getByRole('button', { name: 'Preferences' });
  const dialog = prefs(page);
  const size = (count: number) => dialog.getByRole('radio', { name: `${count} resources` });
  const compact = dialog.getByRole('radio', { name: 'Compact' });
  const typeColumn = dialog.getByRole('checkbox', { name: 'Type' });
  const confirm = dialog.getByRole('button', { name: 'Confirm' });
  const decline = page.getByRole('radio', { name: 'Decline changes' });

  // Native focus can return before the queued close event runs Dialog's fallback.
  const closeDialog = async (dismiss: () => Promise<void>) => {
    await dialog.evaluate((element) => {
      element.setAttribute('data-close-observed', 'false');
      element.addEventListener(
        'close',
        () => queueMicrotask(() => element.setAttribute('data-close-observed', 'true')),
        { once: true },
      );
    });
    await dismiss();
    await expect(page.locator('dialog[data-close-observed]')).toHaveAttribute(
      'data-close-observed',
      'true',
    );
  };

  const expectCurrentDraft = async () => {
    await expect(size(20)).toBeChecked();
    await expect(compact).toBeChecked();
    await expect(typeColumn).not.toBeChecked();
  };
  const editDraft = async () => {
    await size(10).check();
    await dialog.getByRole('radio', { name: 'Comfortable' }).check();
    await typeColumn.check();
  };

  await invoker.press('Enter');
  await expect(dialog.getByRole('checkbox', { name: 'Name' })).toBeDisabled();
  await size(20).check();
  await compact.check();
  await typeColumn.uncheck();
  await closeDialog(() => confirm.click());
  await expect(invoker).toBeFocused();
  await expect(rows).toHaveCount(20);
  await expect(page.locator('.hielo-table')).toHaveAttribute('data-hielo-density', 'compact');
  const appliedHeaders = await headers(page);
  const reported = page.getByTestId('reported');
  const accepted = (await reported.textContent())!;
  const expectCurrentTable = async () => {
    await expect(rows).toHaveCount(20);
    await expect(page.locator('.hielo-table')).toHaveAttribute('data-hielo-density', 'compact');
    expect(await headers(page)).toEqual(appliedHeaders);
  };

  for (const dismissal of ['Cancel', 'Escape']) {
    // Start at body and witness a trusted click with the original focus still at body in WebKit.
    await invoker.evaluate((button) => {
      (document.activeElement as HTMLElement).blur();
      button.addEventListener(
        'click',
        (event) => {
          button.dataset['pointerOpen'] = String(
            event.isTrusted && document.activeElement === document.body,
          );
        },
        { capture: true, once: true },
      );
    });
    await expect(page.locator('body')).toBeFocused();
    await invoker.click();
    if (!clickFocusesButtons(page)) {
      await expect(invoker).toHaveAttribute('data-pointer-open', 'true');
    }
    await expectCurrentDraft();
    await editDraft();
    await closeDialog(() =>
      dismissal === 'Cancel'
        ? dialog.getByRole('button', { name: 'Cancel' }).click()
        : page.keyboard.press('Escape'),
    );
    await expect(dialog).toBeHidden();
    await expect.soft(invoker, `${dismissal} returns focus to Preferences`).toBeFocused();
    await expect(reported).toHaveText(accepted);
    await expectCurrentTable();
  }

  await decline.check();
  await invoker.click();
  await expectCurrentDraft();
  await editDraft();
  // Move focus after the modal stops making the page inert and before Dialog handles close.
  await dialog.evaluate(
    (element, outside) => {
      const observer = new MutationObserver(() => {
        observer.disconnect();
        outside.focus();
      });
      observer.observe(element, { attributeFilter: ['open'] });
      element.addEventListener('close', () => (outside.dataset['dialogClosed'] = 'true'), {
        once: true,
      });
    },
    await decline.elementHandle(),
  );
  await confirm.click();
  await expect(dialog).toBeHidden();
  await expect(decline).toHaveAttribute('data-dialog-closed', 'true');
  await expect(decline).toBeFocused();
  await expect(reported).toContainText('"density":"comfortable"');
  await expectCurrentTable();
  await invoker.click();
  await expectCurrentDraft();
});

test('wrap lines applies only on Confirm and survives a query change and reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 800 });
  await page.addInitScript(() => {
    const key = 'hielo-playground-table-local';
    if (localStorage.getItem(key) === null) {
      const columns = [
        { id: 'name', visible: true, width: 80 },
        ...['type', 'size', 'modified', 'readingState'].map((id) => ({
          id,
          visible: true,
          width: 180,
        })),
      ];
      localStorage.setItem(key, JSON.stringify({ version: 1, columns }));
    }
  });
  await page.goto('/?wrap-lines#/table');
  const cell = page.locator(
    'tbody tr[data-row-key="objects/report-001.csv"] [data-column-key="name"]',
  );
  const lineCount = () =>
    cell.evaluate((element) => {
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let text = walker.nextNode();
      while (text !== null && text.textContent?.trim() !== 'report-001.csv') {
        text = walker.nextNode();
      }
      if (text === null) return 0;
      const range = document.createRange();
      range.selectNodeContents(text);
      // A single line can produce several text fragments, including with ellipsis.
      return new Set(Array.from(range.getClientRects(), (rect) => Math.round(rect.top))).size;
    });
  const trigger = page.getByRole('button', { name: 'Preferences' });
  const dialog = prefs(page);
  const wrap = dialog.getByRole('checkbox', { name: 'Wrap lines' });

  await expect.poll(lineCount).toBeGreaterThan(1);
  await trigger.click();
  await expect(wrap).toBeChecked();
  await wrap.press('Space');
  await expect(wrap).not.toBeChecked();
  await expect.poll(lineCount).toBeGreaterThan(1);
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect.poll(lineCount).toBeGreaterThan(1);

  await trigger.click();
  await expect(wrap).toBeChecked();
  await wrap.uncheck();
  await dialog.getByRole('radio', { name: '20 resources' }).check();
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('tbody tr[data-row-key]')).toHaveCount(20);
  const singleLine = cell.locator('.hielo-table__nowrap');
  await expect(singleLine).toHaveText('report-001.csv');
  await expect(singleLine).toHaveCSS('white-space', 'nowrap');
  await expect(singleLine).toHaveCSS('text-overflow', 'ellipsis');
  await expect.poll(lineCount).toBe(1);
  await expect
    .poll(() => singleLine.evaluate((element) => element.scrollWidth > element.clientWidth))
    .toBe(true);

  await page.reload();
  await expect(page.locator('tbody tr[data-row-key]')).toHaveCount(20);
  await expect(singleLine).toHaveCSS('white-space', 'nowrap');
  await expect.poll(lineCount).toBe(1);
  await trigger.click();
  await expect(wrap).not.toBeChecked();
  await wrap.check();
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await page.reload();
  await expect.poll(lineCount).toBeGreaterThan(1);
});

for (const theme of ['light', 'dark'] as const) {
  test(`striped rows persist and keep selected text legible in the ${theme} theme`, async ({
    page,
  }) => {
    await page.goto('/?striped-rows#/table');
    await chooseAppearance(page, theme, 'comfortable');
    const rows = page.locator('tbody tr[data-row-key]');
    const shaded = page.locator('tbody tr[data-shaded]');
    const trigger = page.getByRole('button', { name: 'Preferences' });
    const dialog = prefs(page);
    const stripes = dialog.getByRole('checkbox', { name: 'Striped rows' });
    const confirm = dialog.getByRole('button', { name: 'Confirm' });
    const saved = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('hielo-playground-table-local') ?? '{}'));

    await expect(rows.nth(1)).toBeVisible();
    await expect(shaded).toHaveCount(0);
    await trigger.click();
    await expect(stripes).not.toBeChecked();
    await stripes.press('Space');
    await expect(stripes).toBeChecked();
    await expect(shaded).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await trigger.click();
    await expect(stripes).not.toBeChecked();
    await stripes.check();
    await dialog.getByRole('radio', { name: '20 resources' }).check();
    await confirm.click();
    await expect(rows).toHaveCount(20);
    await expect(shaded).toHaveCount(10);
    await expect(rows.nth(0)).not.toHaveAttribute('data-shaded');
    await expect(rows.nth(1)).toHaveAttribute('data-shaded', '');
    await expect.poll(saved).toMatchObject({ pageSize: 20, stripedRows: true });

    await page.getByRole('checkbox', { name: 'Sticky header and columns' }).check();
    const stripedRow = rows.nth(1);
    const selection = stripedRow.getByRole('checkbox');
    const fills = (token: string) =>
      stripedRow.evaluate((row, token) => {
        const cell = row.querySelector('th.hielo-sticky[scope="row"]')!;
        const probe = document.createElement('span');
        probe.style.backgroundColor = `var(${token})`;
        cell.append(probe);
        const expected = getComputedStyle(probe).backgroundColor;
        probe.remove();
        const actual = getComputedStyle(cell).backgroundColor;
        const luminance = (colour: string) => {
          const [r, g, b] = Array.from(colour.matchAll(/\d+/g), ([value]) => {
            const channel = Number(value) / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const values = [luminance(getComputedStyle(cell).color), luminance(actual)];
        return {
          correctFills: getComputedStyle(row).backgroundColor === expected && actual === expected,
          contrast: (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05),
        };
      }, token);
    const expectFill = async (token: string) => {
      await expect.poll(async () => (await fills(token)).correctFills).toBe(true);
      expect((await fills(token)).contrast).toBeGreaterThanOrEqual(4.5);
    };

    await expectFill('--hielo-color-background');
    await selection.check();
    await expect(selection).toBeChecked();
    await expectFill('--hielo-color-surface-hover');
    await selection.uncheck();
    await expectFill('--hielo-color-background');

    await page.getByRole('button', { name: /^Type/ }).click();
    await expect.poll(saved).toMatchObject({
      sort: [{ columnId: 'type', direction: 'asc' }],
      stripedRows: true,
    });
    await page.reload();
    await expect(shaded).toHaveCount(10);
    await trigger.click();
    await expect(stripes).toBeChecked();
    await stripes.uncheck();
    await confirm.click();
    await expect(shaded).toHaveCount(0);
    await expect.poll(saved).toMatchObject({ stripedRows: false });
    await page.reload();
    await expect(rows.nth(1)).toBeVisible();
    await expect(shaded).toHaveCount(0);
  });
}

test('sticky preferences follow visible order, survive reports and keep offsets aligned', async ({
  page,
}) => {
  await page.setViewportSize({ width: 980, height: 800 });
  await page.addInitScript(() => {
    const key = 'hielo-playground-table-local';
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(
        key,
        JSON.stringify({ version: 1, columns: [{ id: 'removed', visible: true }] }),
      );
    }
  });
  await page.goto('/?sticky-columns#/table');
  const trigger = page.getByRole('button', { name: 'Preferences' });
  const dialog = prefs(page);
  const first = dialog.getByLabel('Freeze from start');
  const last = dialog.getByLabel('Freeze from end');
  const leaf = (key: string) => page.locator(`thead tr:last-child th[data-column-key="${key}"]`);

  await trigger.click();
  await expect(first).toHaveValue('3');
  await expect(last).toHaveValue('1');
  await expect(first.locator('option').filter({ hasText: 'removed' })).toHaveCount(0);
  await first.selectOption('0');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(leaf('type')).toHaveAttribute('data-sticky', 'start');

  await trigger.click();
  await expect(first).toHaveValue('3');
  await dialog.getByRole('checkbox', { name: 'Type', exact: true }).uncheck();
  await dialog.getByRole('button', { name: 'Move Modified up' }).click();
  await expect(first.locator('option[value="3"]')).toContainText('Modified');
  await expect(first.locator('option').filter({ hasText: 'Type' })).toHaveCount(0);
  await expect(last.locator('option')).toHaveCount(3);
  await last.selectOption('2');
  await dialog.getByRole('radio', { name: '20 resources' }).check();
  await dialog.getByRole('button', { name: 'Confirm' }).click();

  await expect(leaf('type')).toHaveCount(0);
  await expect(leaf('modified')).toHaveAttribute('data-sticky', 'start');
  await expect(leaf('readingState')).toHaveAttribute('data-sticky', 'end');
  await expect(leaf('size')).not.toHaveAttribute('data-sticky');
  await leaf('modified')
    .getByRole('button', { name: /^Modified/ })
    .click();
  await leaf('name').getByRole('separator', { name: 'Resize Name' }).press('ArrowRight');
  await expect
    .poll(() =>
      page.evaluate(() => {
        const value = localStorage.getItem('hielo-playground-table-local');
        return value === null ? null : JSON.parse(value);
      }),
    )
    .toMatchObject({
      pageSize: 20,
      sort: [{ columnId: 'modified', direction: 'asc' }],
      stickyColumns: { first: 3, last: 2 },
    });

  await page.reload();
  await expect.poll(() => headers(page)).toEqual(['name', 'modified', 'size', 'readingState']);
  const region = page.getByRole('region', { name: 'Objects', exact: true });
  await expect(leaf('modified')).toHaveAttribute('data-sticky', 'start');
  await expect(leaf('readingState')).toHaveAttribute('data-sticky', 'end');
  await region.evaluate((element) => {
    element.scrollLeft = 65;
    element.scrollTop = 100;
  });
  await expect
    .poll(() => region.evaluate((element) => Math.min(element.scrollLeft, element.scrollTop)))
    .toBeGreaterThan(0);
  await expect
    .poll(() =>
      region.evaluate((element) => {
        const bounds = (selector: string) =>
          element.querySelector(selector)!.getBoundingClientRect();
        const head = (cell: string) => bounds(`thead tr:last-child ${cell}`);
        const row = (cell: string) => bounds(`tbody tr[data-row-key] ${cell}`);
        const modified = '[data-column-key="modified"]';
        const reading = '[data-column-key="readingState"]';
        const actions = '[data-column-kind="actions"]';
        const top = element.getBoundingClientRect().top + element.clientTop;
        return Math.max(
          Math.abs(bounds('thead').top - top),
          Math.abs(head('[data-column-key="name"]').right - head(modified).left),
          Math.abs(head(reading).right - head(actions).left),
          Math.abs(head(modified).left - row(modified).left),
          Math.abs(head(reading).right - row(reading).right),
        );
      }),
    )
    .toBeLessThan(2);

  await trigger.click();
  await expect(first).toHaveValue('3');
  await expect(last).toHaveValue('2');
  await first.selectOption('0');
  await last.selectOption('0');
  await dialog.getByRole('button', { name: 'Confirm' }).click();
  await page.reload();
  await expect(leaf('modified')).not.toHaveAttribute('data-sticky');
  await expect(leaf('readingState')).not.toHaveAttribute('data-sticky');
});

test('a density-only change keeps the current page', async ({ page }) => {
  await openTable(page);
  await page
    .getByRole('navigation', { name: 'Objects pages' })
    .getByRole('button', { name: 'Page 2' })
    .click();
  await page.getByRole('button', { name: 'Preferences' }).click();
  await prefs(page).getByRole('radio', { name: 'Compact' }).check();
  await prefs(page).getByRole('button', { name: 'Confirm' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Objects pages' }).getByRole('button', { name: 'Page 2' }),
  ).toHaveAttribute('aria-current', 'page');
});

// The handle reports its header's rendered width.
async function expectRendered(page: Page, name: string) {
  const handle = page.getByRole('separator', { name });
  await expect
    .poll(async () => {
      const rendered = await handle.evaluate((node) =>
        Math.round(node.closest('th')!.getBoundingClientRect().width),
      );
      return Number(await handle.getAttribute('aria-valuenow')) - rendered;
    })
    .toBe(0);
}

test('an auto-width handle follows layout as the viewport changes', async ({ page }) => {
  await openTable(page);
  await expectRendered(page, 'Resize Type');
  const before = await page
    .getByRole('separator', { name: 'Resize Type' })
    .getAttribute('aria-valuenow');
  await page.setViewportSize({ width: 900, height: 800 });
  await expectRendered(page, 'Resize Type');
  expect(
    await page.getByRole('separator', { name: 'Resize Type' }).getAttribute('aria-valuenow'),
  ).not.toBe(before);
});

test('a cancelled drag drops its preview and later moves change nothing', async ({ page }) => {
  await openTable(page);
  const handle = page.getByRole('separator', { name: 'Resize Name' });
  await expect(handle).toHaveAttribute('aria-valuenow', '240');
  const box = (await handle.boundingBox())!;
  const y = box.y + box.height / 2;
  // The mouse's pointer id differs by engine (1 in Chromium, 0 in Firefox): cancel that one.
  await handle.evaluate((node) =>
    node.addEventListener(
      'pointerdown',
      (event) =>
        ((node as HTMLElement).dataset['pointer'] = String((event as PointerEvent).pointerId)),
      { once: true },
    ),
  );
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 60, y);
  await expect(handle).not.toHaveAttribute('aria-valuenow', '240');
  await handle.evaluate((node) =>
    node.dispatchEvent(
      new PointerEvent('pointercancel', {
        pointerId: Number((node as HTMLElement).dataset['pointer']),
        bubbles: true,
      }),
    ),
  );
  await expect(handle).toHaveAttribute('aria-valuenow', '240');
  await page.mouse.move(box.x + 120, y);
  await page.mouse.up();
  await page.waitForTimeout(100);
  await expect(handle).toHaveAttribute('aria-valuenow', '240');
});

test('columns resize by keyboard and pointer within bounds, in pixels, and persist', async ({
  page,
}) => {
  await openTable(page);
  const handle = page.getByRole('separator', { name: 'Resize Name' });
  await expect(handle).toHaveAttribute('aria-valuenow', '240');
  await expect(handle).toHaveAttribute('aria-valuetext', '240 pixels');
  await handle.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', '260');
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x - 400, box.y + box.height / 2);
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuenow', '80');
  await expectRendered(page, 'Resize Name');
  await page.reload();
  await expect(page.getByRole('separator', { name: 'Resize Name' })).toHaveAttribute(
    'aria-valuenow',
    '80',
  );
});

const draftOrder = (page: Page) =>
  prefs(page)
    .locator('[data-column-row]')
    .evaluateAll((rows) => rows.map((row) => (row as HTMLElement).dataset['columnRow']));

test.describe('reordering columns by dragging', () => {
  test('a mouse drag on a handle moves the column, and Confirm saves it', async ({ page }) => {
    await openTable(page);
    await page.getByRole('button', { name: 'Preferences' }).click();
    const handle = prefs(page).getByRole('button', { name: 'Reorder Reading state' });
    const typeRow = prefs(page).locator('[data-column-row="type"]');
    const from = (await handle.boundingBox())!;
    const to = (await typeRow.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + 4, { steps: 8 });
    await expect(typeRow).toHaveAttribute('data-drop', 'before');
    await page.mouse.up();
    expect(await draftOrder(page), 'the drop did not move the column').toEqual([
      'name',
      'readingState',
      'type',
      'size',
      'modified',
    ]);
    await expectFocus(page, 'button:Reorder Reading state');
    await prefs(page).getByRole('button', { name: 'Confirm' }).click();
    expect(await headers(page)).toEqual(['name', 'readingState', 'type', 'size', 'modified']);
  });

  test('keyboard dragging picks up, moves and drops; Escape puts it back and keeps the dialog', async ({
    page,
  }) => {
    await openTable(page);
    await page.getByRole('button', { name: 'Preferences' }).click();
    const handle = prefs(page).getByRole('button', { name: 'Reorder Modified' });
    await handle.focus();
    await page.keyboard.press('Space');
    await expect(handle).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect
      .poll(() => draftOrder(page), { message: 'keyboard dragging did not move the column' })
      .toEqual(['name', 'modified', 'type', 'size', 'readingState']);
    await expectFocus(page, 'button:Reorder Modified');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    await expect(prefs(page), 'Escape closed the dialog during a drag').toBeVisible();
    expect(await draftOrder(page), 'Escape did not put the column back').toEqual([
      'name',
      'modified',
      'type',
      'size',
      'readingState',
    ]);
    await expect(prefs(page).getByRole('button', { name: 'Reorder Modified' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test('a grouped column stays with its group', async ({ page }) => {
    await openTable(page);
    await page.getByRole('checkbox', { name: 'Sticky header and columns' }).check();
    await page.getByRole('button', { name: 'Preferences' }).click();
    const before = await draftOrder(page);
    await prefs(page).getByRole('button', { name: 'Reorder Size' }).focus();
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowUp');
    await expect(prefs(page).locator('[aria-live="polite"]')).toHaveText(
      /^Size: Stays with its group/,
    );
    await page.keyboard.press('Enter');
    expect(await draftOrder(page), 'a group was split').toEqual(before);
  });
});

test('the buttons, pointer dragging and keyboard dragging save the same order', async ({
  page,
}) => {
  const expected = ['name', 'modified', 'type', 'size', 'readingState'];
  const confirmAndReload = async () => {
    await prefs(page).getByRole('button', { name: 'Confirm' }).click();
    await page.reload();
    await expect(page.locator('tbody tr').first()).toBeVisible();
    return headers(page);
  };
  // Each input starts from the default order, which the reload after each one would keep.
  await openTable(page);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Preferences' }).click();
  await prefs(page).getByRole('button', { name: 'Move Modified up' }).click();
  await prefs(page).getByRole('button', { name: 'Move Modified up' }).click();
  expect(await confirmAndReload(), 'the buttons saved another order').toEqual(expected);

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Preferences' }).click();
  const handle = prefs(page).getByRole('button', { name: 'Reorder Modified' });
  const typeRow = prefs(page).locator('[data-column-row="type"]');
  const from = (await handle.boundingBox())!;
  const to = (await typeRow.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + 4, { steps: 8 });
  await page.mouse.up();
  expect(await confirmAndReload(), 'pointer dragging saved another order').toEqual(expected);

  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Preferences' }).click();
  await prefs(page).getByRole('button', { name: 'Reorder Modified' }).focus();
  for (const key of ['Space', 'ArrowUp', 'ArrowUp', 'Space']) {
    await page.keyboard.press(key);
  }
  expect(await confirmAndReload(), 'keyboard dragging saved another order').toEqual(expected);
});
