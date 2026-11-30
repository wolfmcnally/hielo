import { expect, test, type Page } from '@playwright/test';

import { expectFocus, openFileBrowser } from './fixtures';

const treeItem = (page: Page, name: string) =>
  page.getByRole('tree').first().locator(`[role="treeitem"][data-label="${name}"]`);
const tableRow = (page: Page, name: string) =>
  page.locator('tbody tr[data-row-key]').filter({
    has: page.locator('th', { hasText: new RegExp(`^\\s*${name.replace('.', '\\.')}\\s*$`) }),
  });
const chooseView = (page: Page, view: 'Tree' | 'Table') =>
  page.getByRole('radio', { name: view, exact: true }).check();

test.describe('file browser: local directory', () => {
  test('switches between tree and table keeping expansion, selection and query', async ({
    page,
  }) => {
    await openFileBrowser(page);
    await page.getByRole('searchbox', { name: 'Search files' }).fill('readme');
    await expect(page.locator('.file-count')).toHaveText('5 matches');
    await chooseView(page, 'Table');
    await expect(page.getByRole('searchbox')).toHaveValue('readme');
    await expect(page.locator('tbody tr[data-row-key]')).toHaveCount(12);
    await page.getByRole('searchbox').fill('');
    await chooseView(page, 'Tree');
    await expect(page.getByRole('searchbox', { name: 'Search files' })).toHaveValue('');
    await treeItem(page, 'docs').focus();
    await page.keyboard.press('ArrowRight');
    await treeItem(page, 'src').focus();
    await page.keyboard.press('Space');
    await chooseView(page, 'Table');
    await expect(tableRow(page, 'docs')).toHaveAttribute('aria-expanded', 'true');
    await expect(tableRow(page, 'src')).toHaveAttribute('aria-selected', 'true');
    await expect(tableRow(page, 'guides')).toHaveAttribute('aria-level', '2');
    await chooseView(page, 'Tree');
    await expect(treeItem(page, 'src')).toHaveAttribute('aria-selected', 'true');
    await expect(treeItem(page, 'guides')).toBeVisible();
  });

  test('search keeps ancestors as context, cannot collapse them, and restores expansion when cleared', async ({
    page,
  }) => {
    await openFileBrowser(page);
    await page.getByRole('searchbox', { name: 'Search files' }).fill('tuning');
    await expect(page.locator('.file-count')).toHaveText('1 match');
    await expect(page.getByRole('treeitem')).toHaveCount(4);
    await expect(treeItem(page, 'docs')).toHaveAttribute('aria-expanded', 'true');
    await treeItem(page, 'docs').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(treeItem(page, 'tuning.md')).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search files' }).fill('');
    await expect(treeItem(page, 'docs')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('treeitem')).toHaveCount(5);
  });

  test('rename and reparent keep the identity, selection and focus of a directory and its descendants', async ({
    page,
  }) => {
    await openFileBrowser(page);
    await treeItem(page, 'docs').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'treeitem:guides');
    const key = await treeItem(page, 'guides').getAttribute('data-item-key');
    await page.keyboard.press('ArrowRight');
    await expect(treeItem(page, 'intro.md')).toBeVisible();
    const childKey = await treeItem(page, 'intro.md').getAttribute('data-item-key');
    await page.keyboard.press('Space');
    await page.keyboard.press('F2');
    await page.getByRole('textbox', { name: 'Rename guides' }).fill('handbook');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'treeitem:handbook');
    await expect(treeItem(page, 'handbook')).toHaveAttribute('data-item-key', key!);
    await expect(treeItem(page, 'handbook')).toHaveAttribute('aria-selected', 'true');
    await expect(treeItem(page, 'intro.md')).toHaveAttribute('aria-level', '3');
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Move' });
    await dialog.locator('[role="treeitem"][data-label="docs"]').focus();
    await page.keyboard.press('ArrowRight');
    await dialog.locator('[role="treeitem"][data-label="archive"]').click();
    await dialog.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(treeItem(page, 'handbook')).toHaveAttribute('aria-level', '3');
    await expect(treeItem(page, 'handbook')).toHaveAttribute('data-item-key', key!);
    await expect(treeItem(page, 'handbook')).toHaveAttribute('aria-selected', 'true');
    await expect(treeItem(page, 'intro.md')).toHaveAttribute('aria-level', '4');
    await expect(treeItem(page, 'intro.md')).toHaveAttribute('data-item-key', childKey!);
    await expectFocus(page, 'treeitem:handbook');
  });

  test('renames from the Actions menu, and moves to the top level or cancels from the dialog', async ({
    page,
  }) => {
    await openFileBrowser(page);
    await treeItem(page, 'assets').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'treeitem:icons');
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Rename' }).click();
    const field = page.getByRole('textbox', { name: 'Rename icons' });
    await expect(field).toBeFocused();
    await field.fill('glyphs');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'treeitem:glyphs');
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Move' });
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(treeItem(page, 'glyphs')).toHaveAttribute('aria-level', '2');
    await expectFocus(page, 'treeitem:glyphs');
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    await dialog.getByRole('radio', { name: 'Top level' }).check();
    await dialog.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(treeItem(page, 'glyphs')).toHaveAttribute('aria-level', '1');
  });

  test('at 360 px wide the table scrolls sideways from the keyboard, the page does not', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await openFileBrowser(page, { view: 'table' });
    const region = page.getByRole('region', { name: 'Local directory' });
    const actions = tableRow(page, 'docs').getByRole('button', { name: /^Actions/ });
    await expect(actions).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
      'the page itself scrolls sideways',
    ).toBe(true);
    await expect(region, 'the overflowing region is not in the tab order').toHaveAttribute(
      'tabindex',
      '0',
    );
    // Inside the region's client box (within its border), before and after scrolling by keyboard.
    const fits = () =>
      actions.evaluate((button) => {
        const outer = button.closest('.hielo-table__region')!;
        const left = outer.getBoundingClientRect().left + outer.clientLeft;
        const box = button.getBoundingClientRect();
        return box.left >= left && box.right <= left + outer.clientWidth;
      });
    expect(await fits(), 'Actions already fits beside the other columns').toBe(false);
    await region.focus();
    await expect(region).toBeFocused();
    for (let press = 0; press < 20; press += 1) {
      await page.keyboard.press('ArrowRight');
    }
    await expect
      .poll(() => region.evaluate((element) => element.scrollLeft), {
        message: 'the arrow keys did not scroll the focused region',
      })
      .toBeGreaterThan(0);
    await expect.poll(fits, { message: 'the keyboard did not bring Actions into view' }).toBe(true);
  });

  test('refuses a move that would repeat a name among the new siblings', async ({ page }) => {
    await openFileBrowser(page);
    await treeItem(page, 'docs').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Home');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'treeitem:readme.md');
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move…', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Move' });
    await expect(dialog.getByText('readme.md already exists there')).toBeVisible();
    await expect(dialog.getByRole('radio', { name: 'Top level' })).toBeDisabled();
  });
});

test.describe('file browser: remote cabinet', () => {
  test('lists prefixes lazily, shows more, and offers no search', async ({ page }) => {
    await openFileBrowser(page, { data: 'remote' });
    await expect(page.getByRole('searchbox')).toHaveCount(0);
    await expect(page.getByRole('treeitem')).toHaveCount(4);
    await treeItem(page, 'plates/').focus();
    await page.keyboard.press('ArrowRight');
    await expect(treeItem(page, 'Loading plates/')).toBeVisible();
    await expect(treeItem(page, 'plates/ (folder marker)')).toBeVisible();
    await expect(treeItem(page, 'scans/')).toHaveAttribute('aria-expanded', 'false');
    await treeItem(page, 'notes/').focus();
    await page.keyboard.press('ArrowRight');
    const more = treeItem(page, 'Show more in notes/');
    await expect(more).toBeVisible();
    await expect(treeItem(page, '2026-11-01.log')).toHaveAttribute('aria-setsize', '-1');
    await more.focus();
    await page.keyboard.press('Enter');
    await expect(treeItem(page, '2026-11-10.log')).toBeVisible();
    await page
      .getByRole('navigation', { name: 'Remote cabinet pages' })
      .getByRole('button', { name: 'Next' })
      .click();
    await expect(treeItem(page, 'register.txt')).toBeVisible();
  });

  test('retries a failed prefix and cancels a load when its parent collapses', async ({ page }) => {
    await openFileBrowser(page, { data: 'remote' });
    await page.getByRole('button', { name: 'Fail its next listing' }).click();
    await treeItem(page, 'notes/').focus();
    await page.keyboard.press('ArrowRight');
    const failed = treeItem(page, "Couldn't load notes/, retry");
    await expect(failed).toBeVisible();
    // An error row's text is drawn in the error colour, like every other error state.
    const colours = await failed.locator('.hielo-tree__error').evaluate((element) => {
      const probe = (token: string) => {
        const span = document.createElement('span');
        span.style.color = `var(${token})`;
        element.parentElement!.append(span);
        const value = getComputedStyle(span).color;
        span.remove();
        return value;
      };
      return {
        drawn: getComputedStyle(element).color,
        error: probe('--hielo-color-status-error'),
        text: probe('--hielo-color-text'),
      };
    });
    expect(colours.error).not.toBe(colours.text);
    expect(colours.drawn, 'the failed row is not in the error colour').toBe(colours.error);
    await failed.focus();
    await page.keyboard.press('Enter');
    await expect(treeItem(page, '2026-11-01.log')).toBeVisible();
    await treeItem(page, 'cabinet/').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await expect(treeItem(page, 'cabinet/')).toHaveAttribute('aria-expanded', 'false');
    await page.waitForTimeout(500);
    await page.keyboard.press('ArrowRight');
    await expect(treeItem(page, 'Loading cabinet/')).toBeVisible();
    await expect(treeItem(page, '2025/')).toBeVisible();
  });

  test('asks before a prefix rename reaches unseen objects, and cancel changes nothing', async ({
    page,
  }) => {
    await openFileBrowser(page, { data: 'remote' });
    await treeItem(page, 'notes/').focus();
    await page.keyboard.press('F2');
    await page.getByRole('textbox', { name: 'Rename notes/' }).fill('journal');
    await page.keyboard.press('Enter');
    const confirm = page.getByRole('dialog', { name: 'Change objects not loaded here?' });
    await expect(confirm).toContainText('12 objects');
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('Rename cancelled')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(treeItem(page, 'notes/')).toBeVisible();
  });

  test('renames a prefix after confirmation and focuses it under its new key', async ({ page }) => {
    await openFileBrowser(page, { data: 'remote' });
    await treeItem(page, 'notes/').focus();
    await page.keyboard.press('F2');
    await page.getByRole('textbox', { name: 'Rename notes/' }).fill('journal');
    await page.keyboard.press('Enter');
    await page
      .getByRole('dialog', { name: 'Change objects not loaded here?' })
      .getByRole('button', { name: 'Continue' })
      .click();
    await expect(treeItem(page, 'journal/')).toHaveAttribute('data-item-key', 'prefix:journal/');
    await expect(treeItem(page, 'notes/')).toHaveCount(0);
    await expectFocus(page, 'treeitem:journal/');
  });

  test('refuses a rename onto an existing key and leaves the cabinet unchanged', async ({
    page,
  }) => {
    await openFileBrowser(page, { data: 'remote' });
    await treeItem(page, 'cabinet/').focus();
    await page.keyboard.press('ArrowRight');
    await treeItem(page, '2025/').focus();
    await page.keyboard.press('ArrowRight');
    await expect(treeItem(page, 'mica.csv')).toBeVisible();
    await treeItem(page, 'quartz.csv').focus();
    await page.keyboard.press('F2');
    await page.getByRole('textbox', { name: 'Rename quartz.csv' }).fill('mica.csv');
    await page.keyboard.press('Enter');
    await expect(page.getByText('cabinet/2025/mica.csv already exists')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(treeItem(page, 'quartz.csv')).toBeVisible();
    await expect(treeItem(page, 'mica.csv')).toBeVisible();
  });
});
