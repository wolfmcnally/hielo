import { expect, test } from '@playwright/test';

import { expectFocus, openFileBrowser, pressTab } from './fixtures';

const item = (page: import('@playwright/test').Page, name: string) =>
  page
    .getByRole('tree', { name: 'Local directory' })
    .locator(`[role="treeitem"][data-label="${name}"]`);

test('checkable ResourceTree cascades through filtered and collapsed branches', async ({
  page,
}) => {
  await page.goto('/#/files/checks');
  const tree = page.getByRole('tree', { name: 'Documents to include' });
  const reports = tree.getByRole('treeitem', { name: 'Reports', exact: true });
  const weekly = tree.getByRole('treeitem', { name: 'Weekly', exact: true });
  const archive = tree.getByRole('treeitem', { name: 'Archive', exact: true });
  const annual = tree.getByRole('treeitem', { name: 'Annual', exact: true });
  const draft = tree.getByRole('treeitem', { name: 'Draft Approval required', exact: true });
  const guide = tree.getByRole('treeitem', { name: 'Guide', exact: true });
  const search = page.getByRole('searchbox', { name: 'Search documents' });
  const checked = page.getByText(/^Checked IDs:/);

  await expect(tree).toHaveAttribute('aria-multiselectable', 'true');
  await expect(tree.locator('[aria-selected]')).toHaveCount(0);
  await expect(tree.getByRole('checkbox')).toHaveCount(0);
  await expect(reports).toHaveAttribute('aria-checked', 'mixed');
  await expect(reports).toMatchAriaSnapshot('- treeitem "Reports" [checked=mixed]');
  await expect(reports).toHaveAttribute('aria-expanded', 'false');
  await expect(checked).toHaveText('Checked IDs: guide, weekly');
  await search.focus();
  await page.keyboard.press('Tab');
  await expect(guide).toBeFocused();

  await search.fill('Weekly');
  await expect(weekly).toBeVisible();
  await expect(annual).toHaveCount(0);
  await expect(guide).toHaveCount(0);
  await expect(reports).toHaveAttribute('aria-checked', 'mixed');
  await expect(checked).toHaveText('Checked IDs: guide, weekly');
  await reports.focus();
  await page.keyboard.press('Space');
  await expect(reports).toBeFocused();
  await expect(reports).toHaveAttribute('aria-checked', 'true');
  await expect(checked).toHaveText('Checked IDs: annual, guide, weekly');

  await search.clear();
  await expect(reports).toHaveAttribute('aria-expanded', 'false');
  await reports.locator('.hielo-expand').click();
  await expect(reports).toBeFocused();
  await expect(checked).toHaveText('Checked IDs: annual, guide, weekly');
  await page.keyboard.press('ArrowRight');
  await expect(weekly).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(archive).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(annual).toBeVisible();
  await expect(annual).toHaveAttribute('aria-checked', 'true');
  await expect(draft).not.toHaveAttribute('aria-checked');
  await draft.focus();
  await page.keyboard.press('Space');
  await expect(checked).toHaveText('Checked IDs: annual, guide, weekly');

  await reports.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(annual).toHaveCount(0);
  await reports.locator('[data-checked="true"]').click();
  await expect(reports).toBeFocused();
  await expect(reports).toHaveAttribute('aria-checked', 'false');
  await expect(checked).toHaveText('Checked IDs: guide');
  await expect(tree.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);
});

test.describe('ResourceTree keyboard', () => {
  test.beforeEach(async ({ page }) => {
    await openFileBrowser(page);
  });

  test('moves through levels with the arrow keys, Home and End', async ({ page }) => {
    await pressTab(page);
    await expect(page.getByRole('treeitem').first()).toBeVisible();
    await item(page, 'docs').focus();
    await page.keyboard.press('ArrowRight');
    await expect(item(page, 'docs')).toHaveAttribute('aria-expanded', 'true');
    await expectFocus(page, 'treeitem:docs');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'treeitem:guides');
    await expect(item(page, 'guides')).toHaveAttribute('aria-level', '2');
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'treeitem:notes');
    await page.keyboard.press('ArrowLeft');
    await expectFocus(page, 'treeitem:docs');
    await page.keyboard.press('ArrowLeft');
    await expect(item(page, 'docs')).toHaveAttribute('aria-expanded', 'false');
    await expect(item(page, 'guides')).toHaveCount(0);
    await page.keyboard.press('End');
    await expectFocus(page, 'treeitem:readme.md');
    await page.keyboard.press('Home');
    await expectFocus(page, 'treeitem:docs');
  });

  test('keyboard focus stays visible beside the selected item', async ({ page }) => {
    await item(page, 'src').click();
    await expect(item(page, 'src')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'treeitem:assets');
    await expect(item(page, 'assets')).not.toHaveAttribute('aria-selected', 'true');
    // Two different treatments: a ring on the focused item, a background on the selected one.
    const look = (name: string) =>
      item(page, name).evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          outline: style.outlineStyle,
          width: style.outlineWidth,
          fill: style.backgroundColor,
        };
      });
    const focused = await look('assets');
    const selected = await look('src');
    expect(focused.outline, 'the focused item shows no focus ring').not.toBe('none');
    expect(parseFloat(focused.width)).toBeGreaterThan(0);
    expect(focused.fill, 'focus and selection look the same').not.toBe(selected.fill);
  });

  test('opens every sibling of the focused item with *, one level only', async ({ page }) => {
    const tree = page.getByRole('tree', { name: 'Local directory' });
    const roots = tree.locator(':scope > li > [role="treeitem"][aria-expanded]');
    const count = await roots.count();
    expect(count).toBeGreaterThan(1);
    await roots.first().focus();
    await page.keyboard.press('*');
    await expect(tree.locator(':scope > li > [role="treeitem"][aria-expanded="true"]')).toHaveCount(
      count,
    );
    // Nothing below the roots opened.
    await expect(
      tree.locator('[role="group"] [role="treeitem"][aria-expanded="true"]'),
      'an item below the roots opened',
    ).toHaveCount(0);
    await expect(roots.first()).toBeFocused();
  });

  test('finds items by typed prefix and keeps focus distinct from selection', async ({ page }) => {
    await item(page, 'docs').focus();
    await page.keyboard.press('p');
    await expectFocus(page, 'treeitem:package.json');
    await page.keyboard.press('Space');
    await expect(item(page, 'package.json')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowUp');
    await expectFocus(page, 'treeitem:assets');
    await expect(item(page, 'assets')).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('Shift+Space');
    await expect(item(page, 'assets')).toHaveAttribute('aria-selected', 'true');
    await expect(item(page, 'package.json')).toHaveAttribute('aria-selected', 'true');
  });

  test('a click on the disclosure opens a folder and leaves selection alone', async ({ page }) => {
    const docs = item(page, 'docs');
    await expect(docs).toHaveAttribute('aria-expanded', 'false');
    await docs.locator('.hielo-expand').first().click();
    await expect(docs).toHaveAttribute('aria-expanded', 'true');
    await expect(item(page, 'guides'), 'the folder did not show its children').toBeVisible();
    await expect(docs).toHaveAttribute('aria-selected', 'false');
  });

  test('two items with the same name stay distinct', async ({ page }) => {
    await item(page, 'docs').focus();
    await page.keyboard.press('ArrowRight');
    const readmes = page
      .getByRole('tree', { name: 'Local directory' })
      .locator('[role="treeitem"][data-label="readme.md"]');
    await expect(readmes).toHaveCount(2);
    await readmes.first().click();
    await expect(readmes.first()).toHaveAttribute('aria-selected', 'true');
    await expect(readmes.last(), 'selecting one readme.md selected the other').toHaveAttribute(
      'aria-selected',
      'false',
    );
    expect(await readmes.first().getAttribute('data-item-key')).not.toBe(
      await readmes.last().getAttribute('data-item-key'),
    );
  });

  test('renames with F2, keeping a rejected save open with its message', async ({ page }) => {
    await item(page, 'docs').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'treeitem:notes');
    await page.keyboard.press('F2');
    const field = page.getByRole('textbox', { name: 'Rename notes' });
    await expect(field).toBeFocused();
    await field.fill('guides');
    await page.keyboard.press('Enter');
    // The message describes the open field; it is also announced, so it appears twice.
    await expect(field).toHaveAccessibleDescription('guides already exists here');
    await expect(field).toBeFocused();
    await field.fill('journal');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'treeitem:journal');
    await expect(item(page, 'journal')).toHaveAttribute('aria-level', '2');
  });

  test('opens the item actions with Shift+F10 and returns to the item on Escape', async ({
    page,
  }) => {
    await item(page, 'src').focus();
    await page.keyboard.press('Shift+F10');
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    await expect(page.getByRole('menuitem', { name: 'Move…', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expectFocus(page, 'treeitem:src');
  });

  test('Shift+F10 opens the actions beside the item when the toolbar has scrolled out of view', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 200 });
    const item = page.getByRole('tree', { name: 'Local directory' }).getByRole('treeitem').first();
    await item.focus();
    // Scroll the page until the toolbar is above the viewport, the item still in it.
    const trigger = page.getByRole('button', { name: /^Actions/ }).first();
    await trigger.evaluate((button) =>
      window.scrollBy(0, button.getBoundingClientRect().bottom + 4),
    );
    expect(
      await trigger.evaluate((button) => button.getBoundingClientRect().bottom < 0),
      'the toolbar is still in view',
    ).toBe(true);
    expect(
      await item.evaluate((row) => {
        const box = row.getBoundingClientRect();
        return box.top >= 0 && box.bottom <= window.innerHeight;
      }),
      'the item left the view',
    ).toBe(true);
    await page.keyboard.press('Shift+F10');
    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    const inView = await menu.evaluate((popup) => {
      const box = popup.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= window.innerHeight;
    });
    expect(inView, 'the menu opened out of view').toBe(true);
    await page.keyboard.press('Escape');
    await expect(item).toBeFocused();
  });

  test('Shift+F10 on an item scrolled out of view since it took focus brings it back, its menu beside it', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 300 });
    const item = page.getByRole('tree', { name: 'Local directory' }).getByRole('treeitem').last();
    await item.focus();
    const outOfView = () =>
      item.evaluate((row) => {
        const box = row.getBoundingClientRect();
        return box.bottom <= 0 || box.top >= window.innerHeight;
      });
    // WebKit reveals a focused element at its next rendering update, so wait for that before
    // the user scrolls the page back to the top; focus stays on the item.
    await expect.poll(outOfView).toBe(false);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    expect(await outOfView(), 'the item is still in view').toBe(true);
    await page.keyboard.press('Shift+F10');
    const menu = page.getByRole('menu');
    await expect(page.getByRole('menuitem').first()).toBeFocused();
    expect(await outOfView(), 'the item stayed out of view').toBe(false);
    const inView = await menu.evaluate((popup) => {
      const box = popup.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= window.innerHeight;
    });
    expect(inView, 'the menu opened out of view').toBe(true);
  });

  test('moves an item under another parent through the Move dialog, refusing a descendant', async ({
    page,
  }) => {
    await item(page, 'docs').focus();
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Move' });
    await expect(dialog).toBeVisible();
    const destinations = dialog.getByRole('tree', { name: 'Destinations' });
    await destinations.locator('[role="treeitem"][data-label="docs"]').focus();
    await page.keyboard.press('ArrowRight');
    const guides = destinations.locator('[role="treeitem"][data-label="guides"]');
    await expect(guides).toHaveAccessibleName('guides Inside a resource being moved');
    await guides.click();
    await expect(guides).toHaveAttribute('aria-selected', 'false');
    await expect(dialog.getByRole('button', { name: 'Move', exact: true })).toBeDisabled();
    await destinations.locator('[role="treeitem"][data-label="assets"]').click();
    await dialog.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(item(page, 'assets')).toHaveAttribute('aria-expanded', 'true');
    await expect(item(page, 'docs')).toHaveAttribute('aria-level', '2');
    await expectFocus(page, 'treeitem:docs');
  });
});

// The strings-and-locale page's tree: three folders a page over a server that can start held
// (?hold), failing (?fail) or without counts (?nocounts).
test.describe('tree states', () => {
  const section = (page: import('@playwright/test').Page) =>
    page.locator('section[aria-labelledby="locale-tree"]');
  const tree = (page: import('@playwright/test').Page) => section(page).locator('.hielo-tree');
  const roots = (page: import('@playwright/test').Page) =>
    tree(page).getByRole('tree', { name: 'Folders' }).locator('[role="treeitem"][aria-level="1"]');

  test('the first load shows one placeholder a row of the page, busy and named Loading', async ({
    page,
  }) => {
    await page.goto('/?hold#/locale');
    const skeleton = tree(page).locator('[data-hielo-skeleton]');
    await expect(skeleton).toBeVisible();
    await expect(tree(page)).toHaveAttribute('aria-busy', 'true');
    await expect(skeleton.getByText('Loading', { exact: true })).toBeAttached();
    await expect(skeleton.locator('.hielo-skeleton__line')).toHaveCount(3);
    await page.getByRole('checkbox', { name: 'Hold requests' }).uncheck();
    await page.getByRole('button', { name: 'Release held requests' }).click();
    await expect(roots(page)).toHaveCount(3);
    await expect(tree(page)).not.toHaveAttribute('aria-busy', 'true');
  });

  test('a disabled item says why, and refuses rename and actions', async ({ page }) => {
    await page.goto('/#/locale');
    const alpha = roots(page).filter({ hasText: 'alpha' });
    await alpha.focus();
    await page.keyboard.press('ArrowRight');
    const locked = tree(page).getByRole('treeitem', { name: /locked\.txt.*Locked by retention/ });
    await expect(locked, 'the reason is not part of the name').toBeVisible();
    await locked.focus();
    await page.keyboard.press('F2');
    await expect(tree(page).getByRole('textbox'), 'a locked item opened a rename').toHaveCount(0);
    await page.keyboard.press('Shift+F10');
    await expect(page.getByRole('menuitem', { name: /Share/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('a failed first load says why and recovers through Retry', async ({ page }) => {
    await page.goto('/?fail#/locale');
    await expect(tree(page)).toContainText('The folder service is unavailable');
    await page.getByRole('checkbox', { name: 'Fail requests' }).uncheck();
    await tree(page).getByRole('button', { name: 'Retry' }).click();
    await expect(roots(page)).toHaveCount(3);
  });

  test('a paged tree tells an empty later page from no matches, and Clear filters restores it', async ({
    page,
  }) => {
    await page.goto('/?nocounts#/locale');
    await expect(roots(page)).toHaveCount(3);
    const search = section(page).getByRole('searchbox', { name: 'Search' });
    await search.fill('a');
    await expect(roots(page)).toHaveCount(3);
    // Without a total, a full page offers the next one; here it is empty.
    await section(page).getByRole('button', { name: 'Next' }).click();
    await expect(tree(page).getByText('No resources on this page')).toBeVisible();
    await expect(
      tree(page).getByText('No matches'),
      'an empty page claimed no matches',
    ).toHaveCount(0);
    await expect(search, 'the empty page dropped the filter').toHaveValue('a');
    await tree(page).getByRole('button', { name: 'Previous page' }).click();
    await expect(roots(page)).toHaveCount(3);

    await search.fill('zzz');
    await expect(tree(page).getByRole('heading', { name: 'No matches' })).toBeVisible();
    await tree(page).getByRole('button', { name: 'Clear filters' }).click();
    await expect(roots(page)).toHaveCount(3);
    await expect(search).toHaveValue('');
  });
});
