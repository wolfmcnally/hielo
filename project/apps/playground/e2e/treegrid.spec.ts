import { expect, test, type Page } from '@playwright/test';

import { openFileBrowser, pressTab } from './fixtures';

/** What has focus in the treegrid: `row:<name>`, `cell:<row name>/<column>` or another element. */
function active(page: Page): Promise<string> {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    const name = (row: Element | null) =>
      row?.querySelector('th')?.textContent?.trim().replace(/\s+/g, ' ') ?? '';
    if (element?.tagName === 'TR') {
      return `row:${name(element)}`;
    }
    if (element?.matches('td, th')) {
      const column = element.dataset['columnKey'] ?? element.dataset['columnKind'] ?? '';
      return `cell:${name(element.parentElement)}/${column}`;
    }
    return element?.tagName.toLowerCase() ?? 'none';
  });
}
const expectActive = (page: Page, expected: string) =>
  expect.poll(() => active(page)).toBe(expected);
const row = (page: Page, name: string) =>
  page
    .locator('tbody tr[data-row-key]')
    .filter({ has: page.locator('th', { hasText: new RegExp(`^\\s*${name}\\s*$`) }) });

test.describe('hierarchical table keyboard', () => {
  test.beforeEach(async ({ page }) => {
    await openFileBrowser(page, { view: 'table' });
    await expect(page.getByRole('treegrid', { name: 'Local directory' })).toBeVisible();
  });

  test('lands on a row and moves between rows, levels and cells', async ({ page }) => {
    await row(page, 'docs').focus();
    await expect(row(page, 'docs')).toHaveAttribute('tabindex', '0');
    await expect(row(page, 'docs')).toHaveAttribute('aria-level', '1');
    await page.keyboard.press('ArrowRight');
    await expect(row(page, 'docs')).toHaveAttribute('aria-expanded', 'true');
    await expectActive(page, 'row:docs');
    await page.keyboard.press('ArrowRight');
    await expectActive(page, 'cell:docs/select');
    await page.keyboard.press('ArrowLeft');
    await expectActive(page, 'row:docs');
    await page.keyboard.press('ArrowDown');
    await expectActive(page, 'row:guides');
    await expect(row(page, 'guides')).toHaveAttribute('aria-level', '2');
    await page.keyboard.press('ArrowLeft');
    await expectActive(page, 'row:docs');
    await page.keyboard.press('ArrowLeft');
    await expect(row(page, 'docs')).toHaveAttribute('aria-expanded', 'false');
    await page.keyboard.press('Control+End');
    await expectActive(page, 'row:readme.md');
    await page.keyboard.press('Home');
    await expectActive(page, 'row:docs');
    await page.keyboard.press('ArrowUp');
    await expectActive(page, 'cell:/select');
    await page.keyboard.press('ArrowDown');
    await expectActive(page, 'cell:docs/select');
  });

  test('selects rows with Space and a range with Shift+Space, leaving with Tab', async ({
    page,
  }) => {
    await row(page, 'src').focus();
    await page.keyboard.press('Space');
    await expect(row(page, 'src')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Shift+Space');
    await expect(row(page, 'assets')).toHaveAttribute('aria-selected', 'true');
    await expect(row(page, 'package.json')).toHaveAttribute('aria-selected', 'true');
    await expectActive(page, 'row:package.json');
    await pressTab(page);
    await expect.poll(() => active(page)).not.toMatch(/^(row|cell):/);
  });

  test('expands by pointer and moves focus to the row, so the arrows act on it', async ({
    page,
  }) => {
    await row(page, 'docs').focus();
    await row(page, 'src').locator('.hielo-expand').click();
    await expect(row(page, 'src')).toHaveAttribute('aria-expanded', 'true');
    await expect(row(page, 'components')).toHaveAttribute('aria-level', '2');
    await expectActive(page, 'row:src');
    await page.keyboard.press('ArrowLeft');
    await expect(row(page, 'src')).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('hierarchical table over the remote cabinet', () => {
  test('retries a failed prefix and shows more from the keyboard, on the state rows', async ({
    page,
  }) => {
    await openFileBrowser(page, { data: 'remote', view: 'table' });
    await page.getByRole('button', { name: 'Fail its next listing' }).click();
    await row(page, 'notes/').focus();
    await page.keyboard.press('ArrowRight');
    const failed = page.locator('tbody tr[data-row-kind="s:error:prefix:notes/"]');
    await expect(failed).toContainText("Couldn't load notes/");
    await page.keyboard.press('ArrowDown');
    await expect(failed).toBeFocused();
    await page.keyboard.press('Enter');
    const more = page.locator('tbody tr[data-row-kind="s:more:prefix:notes/"]');
    await expect(more).toContainText('Show more in notes/');
    await expect(row(page, '2026-11-05.log')).toHaveAttribute('aria-setsize', '-1');
    await more.focus();
    await page.keyboard.press('Enter');
    await expect(row(page, '2026-11-10.log')).toBeVisible();
  });
});
