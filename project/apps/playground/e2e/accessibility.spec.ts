import { expect, test } from '@playwright/test';
import {
  addFilter,
  axeViolations,
  COMBINATIONS,
  openCustomTable,
  openFileBrowser,
  openPrimitives,
  openScale,
  openTable,
  filterInput,
} from './fixtures';

for (const [theme, density] of COMBINATIONS) {
  test.describe(`${theme} theme, ${density} density`, () => {
    test.beforeEach(async ({ page }) => {
      await openPrimitives(page, { theme, density });
    });

    test('the closed page has no axe-detectable WCAG A or AA violation', async ({ page }) => {
      expect(await axeViolations(page)).toEqual([]);
    });

    test('an open menu has none', async ({ page }) => {
      await page.getByRole('button', { name: 'Actions', exact: true }).click();
      await expect(page.getByRole('menu', { name: 'Actions', exact: true })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });

    test('an open dialog has none', async ({ page }) => {
      await page.getByRole('button', { name: 'Rename', exact: true }).click();
      await expect(page.getByRole('dialog', { name: 'Rename folder' })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });

    test('an open popover has none', async ({ page }) => {
      await page.getByRole('button', { name: 'Reading state' }).click();
      await expect(page.getByRole('dialog', { name: 'Reading state' })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });

    test('an open menubar menu and a shown tooltip have none', async ({ page }) => {
      await page
        .getByRole('menubar', { name: 'Editor' })
        .getByRole('menuitem', { name: 'Edit' })
        .click();
      await expect(page.getByRole('menu', { name: 'Edit' })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
      await page.keyboard.press('Escape');
      // The pointer left over from the click must not hover another control's tooltip open.
      await page.mouse.move(0, 0);
      await page
        .getByRole('toolbar', { name: 'Resource actions' })
        .getByRole('button', { name: 'Reload' })
        .focus();
      await expect(page.getByRole('tooltip')).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });
  });
}

for (const [theme, density] of COMBINATIONS) {
  test.describe(`table showcase, ${theme} theme, ${density} density`, () => {
    test('the local table with rows selected and the preferences open has none', async ({
      page,
    }) => {
      await openTable(page, 'local', { theme, density });
      // Reached by position, not by name, so an unlabelled control still reaches the scan.
      await page.locator('thead input.hielo-selection').click();
      expect(await axeViolations(page)).toEqual([]);
      await page.getByRole('button', { name: 'Preferences' }).click();
      await expect(page.getByRole('dialog', { name: 'Preferences' })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });

    // Unscrolled: scrolled content passes under the sticky regions, so a control part-way
    // under one is partly covered until it scrolls clear (focus scrolls it clear).
    test('the sticky table with grouped headers has none', async ({ page }) => {
      await openTable(page, 'local', { theme, density });
      await page.getByRole('checkbox', { name: 'Sticky header and columns' }).check();
      await expect(page.locator('thead th[scope="colgroup"]').first()).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });

    test('the property filter with joined tokens and its list open has none', async ({ page }) => {
      await openTable(page, 'local', { theme, density });
      await addFilter(page, 'Type = csv');
      await addFilter(page, 'Size in bytes < 1000000');
      await filterInput(page).fill('Reading state = ');
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('option', { name: 'Deep-frozen' })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });

    test('the remote grid with an editor open has none', async ({ page }) => {
      await openTable(page, 'remote', { theme, density });
      await page.getByRole('button', { name: 'Edit Name of report-001.csv' }).click();
      // Reached by its class, not by name, so an unlabelled editor still reaches the scan.
      await expect(page.locator('.hielo-edit__input')).toBeFocused();
      expect(await axeViolations(page)).toEqual([]);
    });
  });
}

for (const [theme, density] of COMBINATIONS) {
  test.describe(`custom table, ${theme} theme, ${density} density`, () => {
    for (const mode of ['native', 'grid'] as const) {
      test(`the ${mode} custom table with a row selected has none`, async ({ page }) => {
        await openCustomTable(page, { theme, density, mode });
        await page.getByRole('checkbox', { name: 'Select report-001.csv' }).check();
        expect(await axeViolations(page)).toEqual([]);
      });
    }
  });
}

for (const [theme, density] of COMBINATIONS) {
  test.describe(`file browser, ${theme} theme, ${density} density`, () => {
    for (const data of ['local', 'remote'] as const) {
      for (const view of ['tree', 'table'] as const) {
        test(`the ${data} ${view} with a branch open and an item selected has none`, async ({
          page,
        }) => {
          await openFileBrowser(page, { data, view, theme, density });
          const first =
            view === 'tree'
              ? page.getByRole('treeitem').first()
              : page.locator('tbody tr[data-row-key]').first();
          await first.focus();
          await page.keyboard.press('ArrowRight');
          await expect(first).toHaveAttribute('aria-expanded', 'true');
          await page.keyboard.press('Space');
          await expect(first).toHaveAttribute('aria-selected', 'true');
          if (data === 'remote') {
            await expect(page.getByText(/^Loading /)).toHaveCount(0);
          }
          expect(await axeViolations(page, { fileBrowserTree: view === 'tree' })).toEqual([]);
        });
      }
    }

    test('the local tree in the middle of a drag has none', async ({ page }) => {
      await openFileBrowser(page, { theme, density });
      const item = (name: string) => page.locator(`[role="treeitem"][data-label="${name}"]`);
      const from = (await item('package.json').locator('.hielo-tree__label').boundingBox())!;
      const to = (await item('src').boundingBox())!;
      await page.mouse.move(from.x + 8, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
      await expect(item('src')).toHaveAttribute('data-drop', 'inside');
      expect(await axeViolations(page, { fileBrowserTree: true })).toEqual([]);
      await page.mouse.up();
    });
  });
}

for (const [theme, density] of COMBINATIONS) {
  test.describe(`virtualized views, ${theme} theme, ${density} density`, () => {
    test('the 100,000-row grid, scrolled to its end, has none', async ({ page }) => {
      await openScale(page, { fixture: 'flat', view: 'table', theme, density });
      await page.locator('tbody tr[data-row-key] th').first().click();
      await page.keyboard.press('Control+End');
      await expect(page.locator('tr[aria-rowindex="100001"]')).toBeVisible();
      expect(await axeViolations(page), 'the virtualized view has axe violations').toEqual([]);
    });

    for (const view of ['tree', 'treegrid'] as const) {
      test(`the deep ${view}, expanded and scrolled away from its top, has none`, async ({
        page,
      }) => {
        await openScale(page, { fixture: 'deep', view, theme, density });
        await page.getByRole('button', { name: 'Expand all' }).click();
        await expect(page.getByTestId('expand-result')).toContainText('stopped');
        const region =
          view === 'tree' ? page.getByRole('tree') : page.locator('.hielo-table__region');
        await region.evaluate((element) => (element.scrollTop = 20_000));
        // A different part of the collection is drawn before the scan: rows far below the
        // first window are rendered (the root stays rendered as everyone's ancestor).
        await expect
          .poll(() =>
            region.evaluate((element) =>
              Math.max(
                ...[...element.querySelectorAll('[data-index]')].map((node) =>
                  Number(node.getAttribute('data-index')),
                ),
              ),
            ),
          )
          .toBeGreaterThan(300);
        expect(await axeViolations(page), 'the virtualized view has axe violations').toEqual([]);
      });
    }
  });
}

test.describe('file browser interaction states', () => {
  test('an open item menu, a rename field, the move dialog and a failed prefix have none', async ({
    page,
  }) => {
    await openFileBrowser(page, { data: 'remote' });
    await page.getByRole('button', { name: 'Fail its next listing' }).click();
    const logs = page.getByRole('treeitem', { name: 'notes/', exact: true });
    await logs.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('treeitem', { name: "Couldn't load notes/, retry" })).toBeVisible();
    expect(await axeViolations(page, { fileBrowserTree: true })).toEqual([]);
    await logs.focus();
    await page.keyboard.press('Shift+F10');
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    expect(await axeViolations(page, { fileBrowserTree: true })).toEqual([]);
    await page.keyboard.press('Escape');
    await page.keyboard.press('F2');
    await expect(page.getByRole('textbox', { name: 'Rename notes/' })).toBeFocused();
    expect(await axeViolations(page, { fileBrowserTree: true })).toEqual([]);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'Move' }).click();
    await expect(page.getByRole('dialog', { name: 'Move' })).toBeVisible();
    expect(await axeViolations(page, { fileBrowserTree: true })).toEqual([]);
  });
});
