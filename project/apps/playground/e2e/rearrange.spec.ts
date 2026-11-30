import { expect, test, type Locator, type Page } from '@playwright/test';

import { expectFocus, openFileBrowser, openScale } from './fixtures';

const tree = (page: Page) => page.getByRole('tree', { name: 'Local directory' });
const treeItem = (page: Page, name: string) =>
  tree(page).locator(`[role="treeitem"][data-label="${name}"]`);
const tableRow = (page: Page, name: string) =>
  page.locator('tbody tr[data-row-key]').filter({
    has: page.locator('th', { hasText: new RegExp(`^\\s*${name.replace('.', '\\.')}\\s*$`) }),
  });
// The tree's own live regions (the Move dialog's picker is a tree with its own).
const polite = (page: Page) => page.locator('.hielo-tree [aria-live="polite"]').first();
const assertive = (page: Page) => page.locator('.hielo-tree [aria-live="assertive"]').first();
const roots = (page: Page) =>
  tree(page)
    .locator('[role="treeitem"][aria-level="1"]')
    .evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset['label']));

// Presses on the name of `from` (never on its controls), moves onto `to` at `at` (a fraction
// of its height), and returns before releasing, so a test can look at the feedback first.
async function dragOnto(page: Page, from: Locator, to: Locator, at = 0.5) {
  const name = from.locator('.hielo-tree__label, th .hielo-table__tree-label').first();
  const start = (await name.boundingBox())!;
  const end = (await to.boundingBox())!;
  const x = start.x + Math.min(start.width / 2, 12);
  await page.mouse.move(x, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(x + 6, start.y + start.height / 2 + 6, { steps: 2 });
  await page.mouse.move(end.x + end.width / 2, end.y + end.height * at, { steps: 8 });
}

async function expand(page: Page, name: string) {
  await treeItem(page, name).focus();
  await page.keyboard.press('ArrowRight');
  await expect(treeItem(page, name)).toHaveAttribute('aria-expanded', 'true');
}

test.describe('rearranging the local directory', () => {
  test('dragging a folder onto another moves it there, announces it and focuses it', async ({
    page,
  }) => {
    await openFileBrowser(page);
    await expand(page, 'docs');
    const key = await treeItem(page, 'notes').getAttribute('data-item-key');
    await dragOnto(page, treeItem(page, 'notes'), treeItem(page, 'archive'));
    await expect(treeItem(page, 'archive')).toHaveAttribute('data-drop', 'inside');
    await page.mouse.up();
    await expect(treeItem(page, 'notes'), 'the drop did not move the folder').toHaveAttribute(
      'aria-level',
      '3',
    );
    await expect(treeItem(page, 'notes')).toHaveAttribute('data-item-key', key!);
    await expect(polite(page)).toHaveText('Moved notes into archive');
    await expectFocus(page, 'treeitem:notes');
  });

  test('a refused target shows why, and releasing there changes nothing', async ({ page }) => {
    await openFileBrowser(page);
    await expand(page, 'docs');
    await expand(page, 'guides');
    // Its own descendant.
    await dragOnto(page, treeItem(page, 'guides'), treeItem(page, 'advanced'));
    await expect(treeItem(page, 'advanced')).toHaveAttribute('data-drop', 'refused');
    await expect(assertive(page)).toHaveText(
      "Can't move into advanced: Inside a resource being moved",
    );
    await expect(
      page.locator('.hielo-drag-label'),
      'the floating label does not show why the target is refused',
    ).toContainText('Inside a resource being moved');
    await page.mouse.up();
    await expect(treeItem(page, 'guides'), 'a refused drop moved the folder').toHaveAttribute(
      'aria-level',
      '2',
    );
    // A file.
    await dragOnto(page, treeItem(page, 'notes'), treeItem(page, 'readme.md').first());
    await expect(assertive(page), 'a file was offered as a destination').toHaveText(
      "Can't move into readme.md: Not a destination",
    );
    await page.mouse.up();
    await expect(treeItem(page, 'notes'), 'a drop onto a file moved the folder').toHaveAttribute(
      'aria-level',
      '2',
    );
    // The application's own rule: a name already used there.
    await treeItem(page, 'docs').focus();
    await page.keyboard.press('ArrowLeft');
    await dragOnto(page, treeItem(page, 'readme.md').last(), treeItem(page, 'docs'));
    await expect(assertive(page)).toHaveText(
      "Can't move into docs: readme.md already exists there",
    );
    await page.mouse.up();
    await expect(
      treeItem(page, 'readme.md').last(),
      'a vetoed drop moved the file',
    ).toHaveAttribute('aria-level', '1');
  });

  test('Escape cancels a drag', async ({ page }) => {
    await openFileBrowser(page);
    await expand(page, 'docs');
    await dragOnto(page, treeItem(page, 'notes'), treeItem(page, 'archive'));
    await page.keyboard.press('Escape');
    await expect(polite(page)).toHaveText('Cancelled moving notes');
    // Released back where it was pressed, a stray click would land on the item and select it.
    const home = (await treeItem(page, 'notes').locator('.hielo-tree__label').boundingBox())!;
    await page.mouse.move(home.x + 8, home.y + home.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect(treeItem(page, 'notes'), 'a cancelled drag moved the folder').toHaveAttribute(
      'aria-level',
      '2',
    );
    await expect(treeItem(page, 'archive')).not.toHaveAttribute('data-drop', /.*/);
    await expect(
      treeItem(page, 'notes'),
      'the cancelled drag clicked the item it was released on',
    ).toHaveAttribute('aria-selected', 'false');
  });

  test('the item menu moves its own item and the selection menu moves the selection', async ({
    page,
  }) => {
    await openFileBrowser(page);
    await expand(page, 'docs');
    await expand(page, 'guides');
    await treeItem(page, 'intro.md').click();
    await treeItem(page, 'setup.md').click({ modifiers: ['Shift'] });
    const moveIntoArchive = async () => {
      const dialog = page.getByRole('dialog', { name: 'Move' });
      await dialog.locator('[role="treeitem"][data-label="docs"]').focus();
      await page.keyboard.press('ArrowRight');
      await dialog.locator('[role="treeitem"][data-label="archive"]').click();
      await dialog.getByRole('button', { name: 'Move', exact: true }).click();
    };
    await treeItem(page, 'intro.md').focus();
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    await moveIntoArchive();
    await expect(polite(page), "the item menu's Move… did not move its own item alone").toHaveText(
      'Moved intro.md into archive',
    );
    await page.getByRole('button', { name: 'Actions for 2 selected', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    await moveIntoArchive();
    await expect(
      polite(page),
      "the selection menu's Move… did not move the whole selection",
    ).toHaveText('Moved 2 items into archive');
  });

  test('dragging a selected item moves the whole selection', async ({ page }) => {
    await openFileBrowser(page);
    await expand(page, 'docs');
    await expand(page, 'guides');
    await treeItem(page, 'intro.md').click();
    await treeItem(page, 'setup.md').click({ modifiers: ['Shift'] });
    await expect(treeItem(page, 'setup.md')).toHaveAttribute('aria-selected', 'true');
    await dragOnto(page, treeItem(page, 'intro.md'), treeItem(page, 'archive'));
    await page.mouse.up();
    await expect(polite(page)).toHaveText('Moved 2 items into archive');
    await expect(treeItem(page, 'intro.md')).toHaveAttribute('aria-level', '3');
    await expect(treeItem(page, 'setup.md'), 'only the dragged item moved').toHaveAttribute(
      'aria-level',
      '3',
    );
  });

  test('a reorder drop and Move up give the same order', async ({ page }) => {
    await openFileBrowser(page);
    expect(await roots(page)).toEqual(['docs', 'src', 'assets', 'package.json', 'readme.md']);
    await dragOnto(page, treeItem(page, 'package.json'), treeItem(page, 'assets'), 0.1);
    await expect(treeItem(page, 'assets')).toHaveAttribute('data-drop', 'before');
    await page.mouse.up();
    const dragged = await roots(page);
    expect(dragged, 'the reorder drop did not reorder').toEqual([
      'docs',
      'src',
      'package.json',
      'assets',
      'readme.md',
    ]);
    await page.reload();
    await treeItem(page, 'package.json').focus();
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move up', exact: true }).click();
    expect(await roots(page), 'Move up and the drop disagree').toEqual(dragged);
    await expect(polite(page)).toHaveText('Moved package.json to position 3 of 5');
  });

  test('in the table, dragging a row onto a folder moves it', async ({ page }) => {
    await openFileBrowser(page);
    await expand(page, 'docs');
    await page.getByRole('radio', { name: 'Table', exact: true }).check();
    await dragOnto(page, tableRow(page, 'notes'), tableRow(page, 'archive'));
    await expect(tableRow(page, 'archive')).toHaveAttribute('data-drop', 'inside');
    await page.mouse.up();
    await expect(tableRow(page, 'notes'), 'the row drop did not move the folder').toHaveAttribute(
      'aria-level',
      '3',
    );
    await expect(
      page
        .locator('.hielo-table [aria-live="polite"]')
        .filter({ hasText: 'Moved notes into archive' }),
    ).toHaveCount(1);
  });
});

test('the floating drag label keeps the look of a region themed differently from the page', async ({
  page,
}) => {
  await openFileBrowser(page);
  await expand(page, 'docs');
  const root = tree(page).locator(
    'xpath=ancestor-or-self::*[contains(@class, "hielo-tree")][last()]',
  );
  await root.evaluate((element) => element.setAttribute('data-hielo-theme', 'dark'));
  const dark = await root.evaluate((element) => {
    const computed = getComputedStyle(element);
    const probe = document.createElement('span');
    element.append(probe);
    probe.style.background = 'var(--hielo-color-surface-raised)';
    probe.style.color = 'var(--hielo-color-text)';
    const colours = {
      background: getComputedStyle(probe).backgroundColor,
      text: getComputedStyle(probe).color,
    };
    probe.remove();
    return { ...colours, scheme: computed.getPropertyValue('--hielo-color-scheme').trim() };
  });
  expect(dark.scheme).toBe('dark');
  await dragOnto(page, treeItem(page, 'notes'), treeItem(page, 'archive'));
  const label = page.locator('.hielo-drag-label');
  await expect(label).toBeVisible();
  const drawn = await label.evaluate((element) => ({
    background: getComputedStyle(element).backgroundColor,
    text: getComputedStyle(element).color,
  }));
  await page.mouse.up();
  expect(drawn, 'the label took the page theme instead of its region').toEqual({
    background: dark.background,
    text: dark.text,
  });
});

test('holding a drag at the edge of a virtual tree scrolls to a folder not rendered at the start', async ({
  page,
}) => {
  await openScale(page, { fixture: 'deep', view: 'tree' });
  const big = page.getByRole('tree', { name: 'Large tree' });
  const item = (label: string) => big.locator(`[role="treeitem"][data-label="${label}"]`);
  await item('level-1').focus();
  await page.keyboard.press('ArrowRight');
  await item('a-1').focus();
  await page.keyboard.press('ArrowRight');
  await expect(item('a-1')).toHaveAttribute('aria-expanded', 'true');
  // Near the end of a-1's 1,500 files; level-2 comes after them and b-1, not yet rendered.
  await big.evaluate(
    (element) => (element.scrollTop = element.scrollHeight - element.clientHeight - 900),
  );
  await expect(item('level-2'), 'the target is already rendered').toHaveCount(0);
  const firstInView = () =>
    big.evaluate((element) => {
      const view = element.getBoundingClientRect();
      const first = [...element.querySelectorAll<HTMLElement>('[role="treeitem"]')].find(
        (candidate) => {
          const box = candidate.getBoundingClientRect();
          return box.top >= view.top + 4 && box.bottom <= view.bottom;
        },
      );
      return first?.dataset['label'] ?? '';
    });
  await expect.poll(firstInView, { message: 'the window did not render' }).toMatch(/^file-1a-/);
  const source = await firstInView();
  await page.evaluate(() =>
    document.querySelector('[role="tree"]')!.scrollIntoView({ block: 'end' }),
  );
  const label = (await item(source).locator('.hielo-tree__label').boundingBox())!;
  const region = (await big.boundingBox())!;
  await page.mouse.move(label.x + 8, label.y + label.height / 2);
  await page.mouse.down();
  await page.mouse.move(label.x + 14, label.y + label.height / 2 + 8, { steps: 2 });
  await page.mouse.move(label.x + 14, region.y + region.height - 4, { steps: 6 });
  await expect(item('level-2'), 'holding at the edge did not reach the folder').toHaveAttribute(
    'data-drop',
    'inside',
    { timeout: 10_000 },
  );
  await page.mouse.up();
  await expect(page.locator('.hielo-tree [aria-live="polite"]')).toHaveText(
    `Moved ${source} into level-2`,
  );
});

test.describe('a deferred move in the virtualized hierarchical table', () => {
  const row = (page: Page, name: string) =>
    page.locator('tbody tr[data-row-key]').filter({
      has: page.locator('th', { hasText: new RegExp(`^\\s*${name}\\s*$`) }),
    });
  const focusedName = (page: Page) =>
    page.evaluate(
      () => document.activeElement?.closest('tr')?.querySelector('th')?.textContent?.trim() ?? '',
    );
  async function moveIntoCollapsed(page: Page, name: string) {
    await openScale(page, { fixture: 'deep', view: 'treegrid' });
    await row(page, 'level-1').focus();
    await page.keyboard.press('ArrowRight');
    await row(page, 'a-1').focus();
    await page.keyboard.press('ArrowRight');
    await expect(row(page, name)).toBeVisible();
    await row(page, name)
      .getByRole('button', { name: `Actions for ${name}` })
      .click();
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Move' });
    await dialog.locator('[role="treeitem"][data-label="level-1"]').focus();
    await page.keyboard.press('ArrowRight');
    await dialog.locator('[role="treeitem"][data-label="b-1"]').click();
    await dialog.getByRole('button', { name: 'Move', exact: true }).click();
  }

  test('focus goes to the row at its former place when the moved row is not shown', async ({
    page,
  }) => {
    await moveIntoCollapsed(page, 'file-1a-5');
    await expect(
      page.locator('.hielo-table [aria-live="polite"]', { hasText: 'Moved file-1a-5 into b-1' }),
    ).toHaveCount(1);
    await expect(row(page, 'file-1a-5'), 'the move did not happen').toHaveCount(0);
    await expect
      .poll(() => focusedName(page), { message: 'focus did not go to the row at its former place' })
      .toBe('file-1a-6');
  });

  test('a move that settles after focus has gone elsewhere leaves focus there', async ({
    page,
  }) => {
    await moveIntoCollapsed(page, 'file-1a-5');
    const elsewhere = page.getByRole('button', { name: 'Collapse all' });
    await elsewhere.focus();
    await expect(
      page.locator('.hielo-table [aria-live="polite"]', { hasText: 'Moved file-1a-5 into b-1' }),
    ).toHaveCount(1);
    await page.waitForTimeout(200);
    await expect(elsewhere, 'a settled move pulled focus back').toBeFocused();
  });
});
