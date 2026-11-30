import { expect, test, type Locator, type Page } from '@playwright/test';

import { prepareCapture } from './capture';
import { addFilter, COMBINATIONS, type Density, type Theme } from './fixtures';

// Screenshot baselines, one set per platform (darwin and linux; regenerate the Linux set with
// `pnpm --filter @hielo/playground baselines:linux`). The table, its toolbar and pagination, and
// the file tree are captured in every theme and density; the other surfaces in two
// representative combinations. The comparison options are the config's.

async function openAt(page: Page, path: string, theme: Theme, density: Density) {
  const [query = '', hash = ''] = path.split('#');
  const params = new URLSearchParams(query);
  params.set('theme', theme);
  params.set('density', density);
  await page.goto(`/?${params.toString()}#${hash}`);
  await expect(page.locator('html')).toHaveAttribute('data-hielo-theme', theme);
  await expect(page.locator('html')).toHaveAttribute('data-hielo-density', density);
  await prepareCapture(page);
}

const objectsTable = (page: Page) => page.locator('.hielo-table').first();
const localTree = (page: Page) =>
  page.locator('.hielo-tree').filter({ has: page.getByRole('tree', { name: 'Local directory' }) });
const treeItem = (page: Page, name: string) =>
  page
    .getByRole('tree', { name: 'Local directory' })
    .locator(`[role="treeitem"][data-label="${name}"]`);

async function expand(page: Page, name: string) {
  await treeItem(page, name).focus();
  await page.keyboard.press('ArrowRight');
  await expect(treeItem(page, name)).toHaveAttribute('aria-expanded', 'true');
}

async function shot(target: Locator, name: string) {
  await target.page().mouse.move(0, 0);
  await expect(target).toHaveScreenshot(`${name}.png`);
}

for (const [theme, density] of COMBINATIONS) {
  const suffix = `${theme}-${density}`;
  test.describe(`${theme} ${density}`, () => {
    test('the objects table with a sort, a selection and two joined filters', async ({ page }) => {
      await openAt(page, '#/table', theme, density);
      await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
      await addFilter(page, 'Type = csv');
      await addFilter(page, 'Reading state = Raw');
      await objectsTable(page).getByRole('button', { name: 'Size', exact: true }).click();
      await objectsTable(page).locator('tbody input.hielo-selection').nth(1).check();
      await objectsTable(page).locator('tbody input.hielo-selection').nth(2).check();
      await page.locator('body').click({ position: { x: 1, y: 1 } });
      await shot(objectsTable(page), `table-${suffix}`);
    });

    test('the file tree with open folders and a selected item', async ({ page }) => {
      await openAt(page, '#/files', theme, density);
      await expect(treeItem(page, 'docs')).toBeVisible();
      await expand(page, 'docs');
      await expand(page, 'guides');
      await treeItem(page, 'intro.md').click();
      await shot(localTree(page), `tree-${suffix}`);
    });
  });
}

for (const [theme, density] of [
  ['light', 'comfortable'],
  ['dark', 'compact'],
] as [Theme, Density][]) {
  const suffix = `${theme}-${density}`;
  test.describe(`${theme} ${density} surfaces`, () => {
    test('the property filter with its value list open, and a token form', async ({ page }) => {
      await openAt(page, '#/table', theme, density);
      await addFilter(page, 'Type = csv');
      const input = page.getByRole('combobox', { name: /^Filter / });
      await input.fill('Reading state = ');
      await expect(page.getByRole('option', { name: 'Deep-frozen' })).toBeVisible();
      await shot(objectsTable(page), `property-values-${suffix}`);
      await input.fill('');
      await page.keyboard.press('Escape');
      await page.getByRole('button', { name: 'Edit filter Type is csv' }).click();
      await expect(page.getByRole('dialog', { name: 'Edit filter' })).toBeVisible();
      await shot(objectsTable(page), `token-form-${suffix}`);
    });

    test('the preferences dialog', async ({ page }) => {
      await openAt(page, '#/table', theme, density);
      await objectsTable(page).getByRole('button', { name: 'Preferences' }).click();
      const dialog = page.getByRole('dialog', { name: 'Preferences' });
      await expect(dialog).toBeVisible();
      await shot(dialog, `preferences-${suffix}`);
    });

    test('the hierarchical table', async ({ page }) => {
      await openAt(page, '#/files', theme, density);
      await page.getByRole('radio', { name: 'Table', exact: true }).check();
      const grid = page.getByRole('treegrid', { name: 'Local directory' });
      const docs = grid
        .locator('tbody tr[data-row-key]')
        .filter({ has: page.locator('th', { hasText: /^\s*docs\s*$/ }) });
      await docs.focus();
      await page.keyboard.press('ArrowRight');
      await expect(docs).toHaveAttribute('aria-expanded', 'true');
      await page.locator('body').click({ position: { x: 1, y: 1 } });
      await shot(page.locator('.hielo-table').filter({ has: grid }), `treegrid-${suffix}`);
    });

    test('the sticky table scrolled under its header and pinned column', async ({ page }) => {
      await openAt(page, '#/table', theme, density);
      await page.getByRole('checkbox', { name: 'Sticky header and columns' }).check();
      const region = page.getByRole('region', { name: 'Objects', exact: true });
      await region.evaluate((element) => {
        element.scrollTop = 160;
        element.scrollLeft = 120;
      });
      await shot(region, `sticky-${suffix}`);
    });

    test('drop feedback while dragging a folder over another', async ({ page }) => {
      await openAt(page, '#/files', theme, density);
      await expand(page, 'docs');
      const name = treeItem(page, 'notes').locator('.hielo-tree__label').first();
      const start = (await name.boundingBox())!;
      const end = (await treeItem(page, 'archive').boundingBox())!;
      await page.mouse.move(start.x + 12, start.y + start.height / 2);
      await page.mouse.down();
      await page.mouse.move(start.x + 18, start.y + start.height / 2 + 6, { steps: 2 });
      await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 8 });
      await expect(treeItem(page, 'archive')).toHaveAttribute('data-drop', 'inside');
      // The pointer stays over the target: only the drop feedback differs from the tree.
      await expect(localTree(page)).toHaveScreenshot(`drop-${suffix}.png`);
      await page.mouse.up();
    });

    test('the loading, empty, no-match, failed and refresh-failed states', async ({ page }) => {
      await openAt(page, '?hold#/locale', theme, density);
      const locale = page.locator('section[aria-labelledby="locale-table"] .hielo-table');
      await expect(locale.locator('[data-hielo-skeleton]')).toBeVisible();
      await shot(locale, `state-loading-${suffix}`);
      await shot(
        page.locator('section[aria-labelledby="locale-empty"] .hielo-table').first(),
        `state-empty-${suffix}`,
      );

      await openAt(page, '?fail#/locale', theme, density);
      await expect(locale.getByRole('button', { name: 'Retry' })).toBeVisible();
      await shot(locale, `state-failed-${suffix}`);

      await openAt(page, '#/table', theme, density);
      await page.getByRole('searchbox', { name: 'Search Objects' }).fill('zzz');
      await expect(page.getByRole('heading', { name: 'No matches' })).toBeVisible();
      await page.locator('body').click({ position: { x: 1, y: 1 } });
      await shot(objectsTable(page), `state-no-matches-${suffix}`);

      await openAt(page, '#/table/remote', theme, density);
      await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
      await page.getByRole('checkbox', { name: 'Fail requests' }).check();
      await objectsTable(page).getByRole('button', { name: 'Refresh' }).click();
      await expect(page.getByText("Couldn't load the latest results.")).toBeVisible();
      await page.locator('body').click({ position: { x: 1, y: 1 } });
      await shot(objectsTable(page), `state-refresh-failed-${suffix}`);
    });
  });
}
