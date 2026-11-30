import { expect, test, type Locator, type Page } from '@playwright/test';
import { chooseAppearance, expectFocus, focused, openPrimitives, pressTab } from './fixtures';

test.beforeEach(async ({ page }) => {
  await openPrimitives(page);
});

const menuExample = (page: Page) => page.locator('#example-menu');
const actions = (page: Page) =>
  menuExample(page).getByRole('button', { name: 'Actions', exact: true });

test('each menu has its own trigger name, expanded state and popup', async ({ page }) => {
  const region = menuExample(page).getByRole('button', { name: 'Region', exact: true });
  await actions(page).click();
  await expect(actions(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(region).toHaveAttribute('aria-expanded', 'false');
  const controls = await actions(page).getAttribute('aria-controls');
  expect(controls).not.toBe(await region.getAttribute('aria-controls'));
  await expect(page.locator(`#${controls}`)).toHaveAccessibleName('Actions');
});

for (const direction of ['ltr', 'rtl'] as const) {
  test(`a ${direction.toUpperCase()} menu anchors at the trigger's inline start`, async ({
    page,
  }) => {
    const example = menuExample(page);
    const trigger = actions(page);
    const menu = example.getByRole('menu', { name: 'Actions' });
    await page.setViewportSize({ width: 1000, height: 700 });
    await example.evaluate((element, dir) => element.setAttribute('dir', dir), direction);
    // Keep both edges well away from the viewport clamp, regardless of the example's layout.
    await trigger.evaluate((element) => {
      Object.assign(element.style, { position: 'fixed', left: '420px', top: '180px' });
    });
    await expect(trigger).toHaveCSS('direction', direction);
    await trigger.press('Enter');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveAttribute('data-placement', 'bottom-start');
    const anchor = (await trigger.boundingBox())!;
    const panel = (await menu.boundingBox())!;
    expect(Math.abs(panel.width - anchor.width)).toBeGreaterThan(20);
    expect(panel.x).toBeGreaterThan(50);
    expect(panel.x + panel.width).toBeLessThan(950);
    const left = direction === 'rtl' ? anchor.x + anchor.width - panel.width : anchor.x;
    expect(Math.abs(panel.x - left)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
}

test('an asynchronous Menu keeps its query and keyboard focus through Retry', async ({ page }) => {
  const example = menuExample(page);
  const trigger = example.getByRole('button', { name: 'Deployment actions', exact: true });
  const dialog = example.getByRole('dialog', { name: 'Deployment actions', exact: true });
  const search = dialog.getByRole('searchbox', { name: 'Search', exact: true });
  const status = dialog.getByRole('status');
  const retry = dialog.getByRole('menuitem', { name: 'Retry', exact: true });
  const publish = dialog.getByRole('menuitem', { name: 'Publish release', exact: true });
  const review = dialog.getByRole('menuitem', { name: 'Review pending revisions', exact: true });
  const result = example.getByTestId('menu-result');

  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await trigger.press('Enter');
  await expect(search).toBeFocused();
  await expect(status).toHaveText('Loading');
  await page.clock.runFor(350);
  await expect(publish).toBeVisible();

  await search.fill('unavailable');
  await expect(status).toHaveText('Loading');
  await expect(publish).toHaveCount(0);
  await page.clock.runFor(350);
  await expect(status).toHaveText('No matches');
  await expect(search).toHaveValue('unavailable');
  await expect(search).toBeFocused();

  await search.fill('revision');
  await expect(status).toHaveText('Loading');
  await page.clock.runFor(50);
  await search.fill('publish');
  await page.clock.runFor(350);
  await expect(status).toHaveText("Couldn't load options.");
  await expect(search).toHaveValue('publish');
  await expect(search).toBeFocused();
  await search.press('ArrowDown');
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('Loading');
  await expect(search).toHaveValue('publish');
  await expect(search).toBeFocused();
  await expect(result).toHaveText('');

  await page.clock.runFor(450);
  await expect(publish).toBeVisible();
  await expect(review).toHaveCount(0);
  await expect(retry).toHaveCount(0);
  await expect(search).toHaveValue('publish');
  await expect(search).toBeFocused();
  await search.press('ArrowDown');
  await expect(publish).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(result).toHaveText('Ran publish-release');

  await page.keyboard.press('Enter');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
});

test('a searchable Menu keeps typing and navigation in their own controls', async ({ page }) => {
  const example = menuExample(page);
  const trigger = example.getByRole('button', { name: 'Searchable actions', exact: true });
  const dialog = example.getByRole('dialog', { name: 'Searchable actions', exact: true });
  const search = dialog.getByRole('searchbox', { name: 'Search', exact: true });
  const list = dialog.getByRole('menu', { name: 'Searchable actions', exact: true });
  const duplicate = list.getByRole('menuitem', { name: 'Duplicate', exact: true });

  await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
  await trigger.click();
  await expect(search).toBeFocused();
  await expect(list.getByRole('menuitem', { name: 'Open', exact: true })).toBeVisible();
  await search.fill('DUplicatX');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.type('e');
  await expect(search).toHaveValue('DUplicate');
  await expect(search).toBeFocused();
  await expect(list.getByRole('menuitem')).toHaveCount(1);
  await expect(list.getByRole('group', { name: 'Edit', exact: true })).toBeVisible();
  await expect(duplicate).toBeVisible();
  await search.press('Enter');
  await expect(example.getByTestId('menu-result')).toHaveText('');

  await search.press('ArrowDown');
  await expect(duplicate).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(search).toBeFocused();
  await search.press('Tab');
  await expect(duplicate).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await search.fill('dupl');
  await search.press('ArrowUp');
  await expect(duplicate).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(example.getByTestId('menu-result')).toHaveText('Ran duplicate');
});

test('a searchable Menu reports no matches and preserves closed disclosures', async ({ page }) => {
  const example = menuExample(page);
  const trigger = example.getByRole('button', { name: 'Searchable actions', exact: true });
  const dialog = example.getByRole('dialog', { name: 'Searchable actions', exact: true });
  const search = dialog.getByRole('searchbox', { name: 'Search', exact: true });
  const disclosure = dialog.getByRole('menuitem', { name: 'Link options', exact: true });
  const details = dialog.getByRole('menuitemcheckbox', { name: 'Include resource details' });

  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(search).toBeFocused();
  await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
  await expect(details).toHaveCount(0);

  await search.fill('details include');
  await expect(details).toBeVisible();
  await expect(disclosure).toHaveCount(0);
  await search.fill('');
  await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
  await expect(details).toHaveCount(0);

  await search.fill('no such action');
  await expect(dialog.getByRole('status')).toHaveText('No matches');
  await expect(dialog.getByRole('menu')).toBeHidden();
  await search.press('ArrowDown');
  await expect(search).toBeFocused();
  await search.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('a disclosure skips collapsed children and recovers focus on application collapse', async ({
  page,
}) => {
  const example = menuExample(page);
  const trigger = example.getByRole('button', { name: 'Share', exact: true });
  const menu = example.getByRole('menu', { name: 'Share', exact: true });
  const heading = menu.getByRole('menuitem', { name: 'Link options', exact: true });
  const child = menu.getByRole('menuitemcheckbox', { name: 'Include resource details' });

  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(heading).toBeFocused();
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  const contentId = await heading.getAttribute('aria-controls');
  expect(contentId).toBeTruthy();
  await expect(menu.locator(`[id="${contentId}"]`)).toHaveCount(1);
  await expect(child).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(heading).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(heading).toHaveAttribute('aria-expanded', 'true');
  await expect(heading).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(child).toBeFocused();
  await page.keyboard.press('Space');
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(child).toHaveCount(0);
  await expect(heading).toBeFocused();
  await expect(menu).toBeVisible();

  await heading.click();
  await expect(child).toHaveAttribute('aria-checked', 'true');
  await heading.click();
  await expect(heading).toHaveAttribute('aria-expanded', 'false');
  await expect(heading).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test('a split menu runs its primary action and opens alternatives independently', async ({
  page,
}) => {
  const example = menuExample(page);
  const primary = example.getByRole('button', { name: 'Open', exact: true });
  const trigger = example.getByRole('button', { name: 'More open options', exact: true });
  const menu = example.getByRole('menu', { name: 'More open options', exact: true });
  const result = example.getByTestId('menu-result');

  await expect(primary).toHaveJSProperty('tagName', 'BUTTON');
  await expect(trigger).toHaveJSProperty('tagName', 'BUTTON');
  expect(await primary.getAttribute('aria-haspopup')).toBeNull();
  expect(await primary.getAttribute('aria-controls')).toBeNull();
  await expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
  await expect(trigger).toHaveAttribute('aria-controls', /.+/);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');

  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Preview' })).toBeFocused();
  await expect(result).toHaveText('');

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await pressTab(page, { shift: true });
  await expect(primary).toBeFocused();
  await page.keyboard.press('Space');
  await expect(result).toHaveText('Ran open');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  await expect(primary).toBeFocused();

  await pressTab(page);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(menu).toBeVisible();
  await expect(result).toHaveText('Ran open');
  await menu.getByRole('menuitem', { name: 'Preview' }).click();
  await expect(result).toHaveText('Ran preview');
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();

  await primary.click();
  await expect(result).toHaveText('Ran open');
  await expect(menu).toBeHidden();
});

test('a split menu mirrors and fits at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 320 });
  const example = menuExample(page);
  const primary = example.locator('.hielo-menu__primary');
  const trigger = example.locator('.hielo-menu__alternatives');

  await primary.scrollIntoViewIfNeeded();
  await expect(primary).toBeInViewport({ ratio: 1 });
  await expect(trigger).toBeInViewport({ ratio: 1 });
  const ltrPrimary = (await primary.boundingBox())!;
  const ltrTrigger = (await trigger.boundingBox())!;
  expect(Math.abs(ltrPrimary.x + ltrPrimary.width - ltrTrigger.x)).toBeLessThanOrEqual(1);
  await expect(trigger).toHaveCSS('border-left-width', '0px');
  await expect(trigger).not.toHaveCSS('border-right-width', '0px');

  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ar-SA');
  await expect(page.locator('main')).toHaveCSS('direction', 'rtl');
  await expect(primary).toHaveAccessibleName('فتح');
  await expect(trigger).toHaveAccessibleName('المزيد من خيارات الفتح');
  await primary.scrollIntoViewIfNeeded();
  await expect(primary).toBeInViewport({ ratio: 1 });
  await expect(trigger).toBeInViewport({ ratio: 1 });
  const rtlPrimary = (await primary.boundingBox())!;
  const rtlTrigger = (await trigger.boundingBox())!;
  expect(Math.abs(rtlTrigger.x + rtlTrigger.width - rtlPrimary.x)).toBeLessThanOrEqual(1);
  await expect(trigger).toHaveCSS('border-right-width', '0px');
  await expect(trigger).not.toHaveCSS('border-left-width', '0px');

  await trigger.click();
  const menu = example.getByRole('menu', { name: 'المزيد من خيارات الفتح', exact: true });
  await expect(menu.getByRole('menuitem', { name: 'معاينة' })).toBeFocused();
  await expect(menu).toBeInViewport({ ratio: 1 });
});

for (const key of ['Enter', 'Space', 'ArrowDown']) {
  test(`${key} opens on the first enabled item, passing over a disabled first item`, async ({
    page,
  }) => {
    await actions(page).focus();
    await page.keyboard.press(key);
    await expectFocus(page, 'menuitem:Open');
  });
}

test('Up Arrow opens on the last item', async ({ page }) => {
  await actions(page).focus();
  await page.keyboard.press('ArrowUp');
  await expectFocus(page, 'menuitem:Delete');
});

test('arrows wrap, Home and End jump, and typing moves to a matching item', async ({ page }) => {
  await actions(page).focus();
  await page.keyboard.press('ArrowUp');
  await expectFocus(page, 'menuitem:Delete');
  await page.keyboard.press('ArrowDown');
  await expectFocus(page, 'menuitem:Archive');
  await page.keyboard.press('End');
  await expectFocus(page, 'menuitem:Delete');
  await page.keyboard.press('Home');
  await expectFocus(page, 'menuitem:Archive');
  await page.keyboard.press('d');
  await expectFocus(page, 'menuitem:Duplicate');
  await page.keyboard.press('d');
  await expectFocus(page, 'menuitem:Delete');
});

test('roles, names and descriptions describe the menu', async ({ page }) => {
  await actions(page).click();
  const menu = menuExample(page).getByRole('menu', { name: 'Actions' });
  await expect(menu.getByRole('group', { name: 'Edit' })).toBeVisible();
  const move = menu.getByRole('menuitem', { name: 'Move', exact: true });
  await expect(move).toHaveAttribute('aria-disabled', 'true');
  await expect(move).toHaveAccessibleDescription('The resource is read-only');
  await expect(
    menu.getByRole('menuitem', { name: 'Duplicate', exact: true }),
  ).toHaveAccessibleDescription('Copies the resource and its tags');
  await expect(move.getByText('The resource is read-only')).toBeVisible();
});

test('a disabled item can be focused but not run', async ({ page }) => {
  await actions(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'menuitem:Open');
  await page.keyboard.press('Home');
  await expectFocus(page, 'menuitem:Archive');
  await page.keyboard.press('Enter');
  await expect(menuExample(page).getByRole('menu', { name: 'Actions' })).toBeVisible();
  await expect(menuExample(page).getByTestId('menu-result')).toHaveText('');
});

test('Enter runs an item, closes the menu, returns focus and announces the real result', async ({
  page,
}) => {
  await actions(page).focus();
  await page.keyboard.press('ArrowUp');
  await expectFocus(page, 'menuitem:Delete');
  await page.keyboard.press('Enter');
  await expect(menuExample(page).getByRole('menu', { name: 'Actions' })).toBeHidden();
  await expectFocus(page, 'button:Actions');
  await expect(actions(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(menuExample(page).getByTestId('menu-result')).toHaveText(
    'Delete failed: the resource is locked',
  );
  await expect(page.locator('[aria-live="polite"]').first()).toHaveText(
    'Delete failed: the resource is locked',
  );
});

test('Escape closes and returns focus to the trigger', async ({ page }) => {
  await actions(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'menuitem:Open');
  await page.keyboard.press('Escape');
  await expect(menuExample(page).getByRole('menu', { name: 'Actions' })).toBeHidden();
  await expectFocus(page, 'button:Actions');
  await expect(actions(page)).toHaveAttribute('aria-expanded', 'false');
});

test('Tab closes and moves on; Shift+Tab closes and lands on the trigger', async ({ page }) => {
  const region = menuExample(page).getByRole('button', { name: 'Region', exact: true });
  await region.focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'menuitem:Region 1');
  await pressTab(page);
  await expect(menuExample(page).getByRole('menu', { name: 'Region' })).toBeHidden();
  await expectFocus(page, 'button:After the menus');
  await region.focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'menuitem:Region 1');
  await page.keyboard.press('Shift+Tab');
  await expect(menuExample(page).getByRole('menu', { name: 'Region' })).toBeHidden();
  await expectFocus(page, 'button:Region');
});

test('clicking the trigger of an open menu closes it', async ({ page }) => {
  await actions(page).click();
  await expect(menuExample(page).getByRole('menu', { name: 'Actions' })).toBeVisible();
  await actions(page).click();
  await expect(menuExample(page).getByRole('menu', { name: 'Actions' })).toBeHidden();
  await expect(actions(page)).toHaveAttribute('aria-expanded', 'false');
});

test('a press on the trigger of an open menu that is dragged off and released elsewhere leaves no open menu without focus', async ({
  page,
}) => {
  await actions(page).click();
  const menu = menuExample(page).getByRole('menu', { name: 'Actions' });
  await expect(menu).toBeVisible();
  const box = (await actions(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 200, { steps: 4 });
  await page.mouse.up();
  // No click reached the trigger. The menu may stay open only while focus is on its trigger or
  // inside it, as in engines where the press focused the trigger; where it did not (Safari on
  // macOS), the menu closes.
  await expect
    .poll(async () => {
      const open = await menu.isVisible();
      const focusHere = await page.evaluate(() => {
        const active = document.activeElement;
        return active?.closest('.hielo-menu') !== null && active !== document.body;
      });
      return !open || focusHere;
    })
    .toBe(true);
});

test('a long menu in a small viewport stays on screen, scrolls by keyboard and stays anchored', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 320 });
  const region = menuExample(page).getByRole('button', { name: 'Region', exact: true });
  await region.scrollIntoViewIfNeeded();
  const menu = menuExample(page).getByRole('menu', { name: 'Region' });
  const lastVisible = async () => {
    const item = (await menu.getByRole('menuitem', { name: 'Region 30' }).boundingBox())!;
    const panel = (await menu.boundingBox())!;
    return item.y >= panel.y && item.y + item.height <= panel.y + panel.height;
  };
  // Up Arrow focuses the last item before the panel's size limit applies.
  await region.focus();
  await page.keyboard.press('ArrowUp');
  await expectFocus(page, 'menuitem:Region 30');
  await expect.poll(lastVisible).toBe(true);
  await page.keyboard.press('Escape');
  await region.focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'menuitem:Region 1');
  const inViewport = async () => {
    const box = (await menu.boundingBox())!;
    return box.y >= 0 && box.y + box.height <= 320 && box.x >= 0 && box.x + box.width <= 360;
  };
  expect(await inViewport()).toBe(true);
  await page.keyboard.press('End');
  await expectFocus(page, 'menuitem:Region 30');
  // Scrolled into the panel's own visible area (the panel is in the top layer).
  expect(await lastVisible()).toBe(true);
  const before = (await menu.boundingBox())!;
  const trigger = (await region.boundingBox())!;
  await page.mouse.wheel(0, 40);
  await expect.poll(async () => (await region.boundingBox())!.y).not.toBe(trigger.y);
  await expect.poll(async () => (await menu.boundingBox())!.y).not.toBe(before.y);
  expect(await inViewport()).toBe(true);
  // Repositioning keeps the panel's own scroll, so the focused item is still visible.
  expect(await lastVisible()).toBe(true);
});

test('a tall menu opening above keeps its own size cap and never covers its trigger', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 1000 });
  const region = menuExample(page).getByRole('button', { name: 'Region', exact: true });
  await region.evaluate((element) => element.scrollIntoView({ block: 'end' }));
  await region.focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'menuitem:Region 1');
  const menu = menuExample(page).getByRole('menu', { name: 'Region' });
  await expect(menu).toHaveAttribute('data-placement', 'top-start');
  const panel = (await menu.boundingBox())!;
  const anchor = (await region.boundingBox())!;
  const cap = await page.evaluate(
    () => 24 * parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
  expect(panel.height).toBeLessThanOrEqual(cap + 1);
  expect(panel.y + panel.height).toBeLessThanOrEqual(anchor.y + 1);
});

test('in a viewport narrower than its minimum width, a menu stays inside it', async ({ page }) => {
  await page.setViewportSize({ width: 150, height: 600 });
  await actions(page).scrollIntoViewIfNeeded();
  await actions(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'menuitem:Open');
  const panel = (await menuExample(page).getByRole('menu', { name: 'Actions' }).boundingBox())!;
  expect(panel.x).toBeGreaterThanOrEqual(0);
  expect(panel.x + panel.width).toBeLessThanOrEqual(150);
});

test('a command that moves focus elsewhere keeps it after the menu closes', async ({ page }) => {
  await menuExample(page).getByRole('button', { name: 'Display', exact: true }).focus();
  await page.keyboard.press('ArrowDown');
  await expectFocus(page, 'menuitem:Zoom');
  await page.keyboard.press('Enter');
  await expect
    .poll(() => focused(page), 'the command kept the focus it moved')
    .toBe('textarea:Document');
});

// Checkbox and radio items, in a Menu and in a Menubar menu of the same shape.
const checkable = [
  {
    name: 'Menu',
    trigger: (page: Page) =>
      menuExample(page).getByRole('button', { name: 'Display', exact: true }),
    triggerFocus: 'button:Display',
    result: (id: string) => `Ran ${id}`,
    resultId: 'menu-result',
  },
  {
    name: 'Menubar',
    trigger: (page: Page) =>
      page.getByRole('menubar', { name: 'Editor' }).getByRole('menuitem', { name: 'View' }),
    triggerFocus: 'menuitem:View',
    result: (id: string) => `view: ${id}`,
    resultId: 'menubar-result',
  },
];

for (const { name, trigger, triggerFocus, result, resultId } of checkable) {
  test.describe(`${name} checkbox and radio items`, () => {
    const open = async (page: Page) => {
      await trigger(page).focus();
      await page.keyboard.press('ArrowDown');
      await expectFocus(page, 'menuitem:Zoom');
    };
    const item = (page: Page, role: 'checkbox' | 'radio', label: string) =>
      page.getByRole(`menuitem${role}`, { name: label, exact: true });
    const expectOpen = (page: Page, open: boolean, message: string) =>
      expect(trigger(page), message).toHaveAttribute('aria-expanded', open ? 'true' : 'false');

    test('arrows reach checkbox and radio items in order and never a separator', async ({
      page,
    }) => {
      await open(page);
      for (const expected of [
        'menuitemcheckbox:Show ruler',
        'menuitemcheckbox:Show grid',
        'menuitemcheckbox:Show minimap',
        'menuitemradio:Fit width',
        'menuitemradio:Fit page',
        'menuitemradio:Light',
        'menuitemradio:Dark',
        'menuitemradio:System',
        'menuitem:Zoom',
      ]) {
        await page.keyboard.press('ArrowDown');
        await expect
          .poll(
            () => focused(page),
            expected.startsWith('menuitemradio')
              ? 'arrow reached the radio item'
              : 'arrow reached the checkbox item',
          )
          .toBe(expected);
      }
    });

    test('typeahead lands on checkbox and radio items by their visible label', async ({ page }) => {
      await page.clock.install();
      await open(page);
      // Each attempt starts a new prefix: the typed prefix lasts 500 ms.
      for (const [keys, expected, message] of [
        ['s', 'menuitemcheckbox:Show ruler', 'checked item reachable by its label'],
        ['f', 'menuitemradio:Fit width', 'typeahead reached the radio item'],
        ['d', 'menuitemradio:Dark', 'typeahead reached the radio item'],
        ['sy', 'menuitemradio:System', 'typeahead reached the radio item'],
      ] as const) {
        await page.clock.fastForward(600);
        for (const key of keys) {
          await page.keyboard.press(key);
        }
        await expect.poll(() => focused(page), message).toBe(expected);
      }
    });

    test('Space changes an item in place, keeping the menu open and focus on the item', async ({
      page,
    }) => {
      await open(page);
      const grid = item(page, 'checkbox', 'Show grid');
      await grid.focus();
      await page.keyboard.press('Space');
      await expectOpen(page, true, 'Space kept the menu open');
      await expect(grid, 'Space changed the checkbox').toHaveAttribute('aria-checked', 'true');
      await expect.poll(() => focused(page), 'Space kept focus').toBe('menuitemcheckbox:Show grid');
      await expect(page.getByTestId(resultId)).toHaveText(result('grid'));

      const dark = item(page, 'radio', 'Dark');
      await dark.focus();
      await page.keyboard.press('Space');
      await expect(dark, 'Space checked the radio').toHaveAttribute('aria-checked', 'true');
      await expect(
        item(page, 'radio', 'Light'),
        'Space unchecked the previous radio',
      ).toHaveAttribute('aria-checked', 'false');
      await expect(item(page, 'radio', 'Fit width'), 'other radio set unchanged').toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(page.getByTestId(resultId), 'Space reported the chosen radio').toHaveText(
        result('dark'),
      );
      await expect.poll(() => focused(page), 'Space kept focus').toBe('menuitemradio:Dark');
      await page.keyboard.press('Space');
      await expect(dark, 'a reselected radio stays checked').toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expectOpen(page, true, 'Space kept the menu open');
    });

    test('holding Space changes an item once and keeps focus on it', async ({ page }) => {
      await open(page);
      const grid = item(page, 'checkbox', 'Show grid');
      await grid.focus();
      // The second keydown of a held key repeats; a repeat that reported again would undo it.
      await page.keyboard.down(' ');
      await page.keyboard.down(' ');
      await page.keyboard.up(' ');
      await expect(grid, 'held Space changed the item once').toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expectOpen(page, true, 'Space kept the menu open');
      await expect.poll(() => focused(page), 'Space kept focus').toBe('menuitemcheckbox:Show grid');
    });

    test('Enter changes an item, closes the menu and returns focus', async ({ page }) => {
      await open(page);
      await page.keyboard.press('ArrowDown');
      await expectFocus(page, 'menuitemcheckbox:Show ruler');
      await page.keyboard.press('Enter');
      await expectOpen(page, false, 'Enter closed the menu');
      await expectFocus(page, triggerFocus);
      await expect(page.getByTestId(resultId)).toHaveText(result('ruler'));
      await open(page);
      await expect(item(page, 'checkbox', 'Show ruler')).toHaveAttribute('aria-checked', 'false');
      await item(page, 'radio', 'Fit page').focus();
      await page.keyboard.press('Enter');
      await expectOpen(page, false, 'Enter closed the menu');
      await expectFocus(page, triggerFocus);
      await open(page);
      await expect(item(page, 'radio', 'Fit page')).toHaveAttribute('aria-checked', 'true');
      await expect(item(page, 'radio', 'Fit width')).toHaveAttribute('aria-checked', 'false');
    });

    test('a click on an item from another focused item changes it and closes the menu', async ({
      page,
    }) => {
      await open(page);
      await item(page, 'checkbox', 'Show grid').click();
      await expectOpen(page, false, 'click closed the menu');
      await expectFocus(page, triggerFocus);
      await expect(page.getByTestId(resultId)).toHaveText(result('grid'));
      await open(page);
      await expect(item(page, 'checkbox', 'Show grid')).toHaveAttribute('aria-checked', 'true');
    });

    test('a disabled checkbox item changes on no route', async ({ page }) => {
      await open(page);
      const minimap = item(page, 'checkbox', 'Show minimap');
      await minimap.focus();
      await page.keyboard.press('Space');
      await page.keyboard.press('Enter');
      await minimap.click({ force: true });
      await expectOpen(page, true, 'disabled checkbox stayed unchanged');
      await expect(page.getByTestId(resultId), 'disabled checkbox stayed unchanged').toHaveText('');
      await expect(minimap).toHaveAttribute('aria-checked', 'false');
    });
  });
}

test('an authored label keeps the command name, typeahead and activation', async ({ page }) => {
  await page.clock.install();
  const trigger = menuExample(page).getByRole('button', { name: 'Display', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const zoom = page.getByRole('menuitem', { name: 'Zoom', exact: true });
  await expect(zoom.getByText('Aa', { exact: true })).toBeVisible();
  await expect(zoom).toHaveAccessibleDescription('Changes the text size Ctrl+=');
  await expect(zoom).toBeFocused();

  await page.keyboard.press('ArrowDown');
  await expectFocus(page, 'menuitemcheckbox:Show ruler');
  await page.keyboard.press('a');
  await expectFocus(page, 'menuitemcheckbox:Show ruler');
  await page.clock.fastForward(600);
  await page.keyboard.press('z');
  await expect(zoom).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(menuExample(page).getByRole('textbox', { name: 'Document' })).toBeFocused();
  await expect(menuExample(page).getByTestId('menu-result')).toHaveText('Ran zoom');
});

// Icons, swatches and shortcuts on the same View menu: Zoom has a shortcut, Show grid an icon
// and a shortcut, Light and Dark swatches.
for (const { name, trigger } of checkable) {
  test.describe(`${name} item decoration`, () => {
    const open = async (page: Page) => {
      await trigger(page).focus();
      await page.keyboard.press('ArrowDown');
      await expectFocus(page, 'menuitem:Zoom');
      return page.locator(`#${await trigger(page).getAttribute('aria-controls')}`);
    };

    test('an icon, swatch or shortcut is not part of the name; the shortcut describes', async ({
      page,
    }) => {
      const menu = await open(page);
      const byId = (id: string) => menu.locator(`[data-item-id="${id}"]`);
      await expect(byId('grid'), 'icon and shortcut left out of the name').toHaveAccessibleName(
        'Show grid',
      );
      await expect(byId('zoom'), 'shortcut left out of the name').toHaveAccessibleName('Zoom');
      await expect(byId('light'), 'swatch left out of the name').toHaveAccessibleName('Light');
      await expect(byId('dark'), 'swatch left out of the name').toHaveAccessibleName('Dark');
      await expect(byId('grid'), 'the shortcut is the description').toHaveAccessibleDescription(
        "Ctrl+'",
      );
      await expect(
        byId('zoom'),
        'the shortcut follows the description',
      ).toHaveAccessibleDescription('Changes the text size Ctrl+=');
    });

    test('typeahead never matches shortcut text', async ({ page }) => {
      await page.clock.install();
      await open(page);
      await page.keyboard.press('s');
      await expectFocus(page, 'menuitemcheckbox:Show ruler');
      // Only shortcuts start with C.
      await page.clock.fastForward(600);
      await page.keyboard.press('c');
      await expect
        .poll(() => focused(page), 'a typed character matched shortcut text')
        .toBe('menuitemcheckbox:Show ruler');
      // Within one prefix: "zoomc" must not reach past the label into "Zoom Ctrl+=".
      await page.clock.fastForward(600);
      for (const key of 'zoom') {
        await page.keyboard.press(key);
      }
      await expectFocus(page, 'menuitem:Zoom');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('c');
      await expect
        .poll(() => focused(page), 'a typed prefix ran on past the label into its shortcut')
        .toBe('menuitemcheckbox:Show ruler');
    });
  });
}

// Where each part of an item sits, measured from the item's content box on the inline axis.
const itemLayout = (page: Page, popup: string) =>
  page.evaluate((popup) => {
    const menu = document.getElementById(popup)!;
    const rtl = getComputedStyle(menu).direction === 'rtl';
    const part = (id: string, selector: string) =>
      menu.querySelector(`[data-item-id="${id}"] ${selector}`)?.getBoundingClientRect();
    const measure = (id: string) => {
      const item = menu.querySelector<HTMLElement>(`[data-item-id="${id}"]`)!;
      const box = item.getBoundingClientRect();
      const style = getComputedStyle(item);
      const start = rtl
        ? box.right - parseFloat(style.paddingRight)
        : box.left + parseFloat(style.paddingLeft);
      const end = rtl
        ? box.left + parseFloat(style.paddingLeft)
        : box.right - parseFloat(style.paddingRight);
      const from = (rect?: DOMRect) => rect && Math.abs((rtl ? rect.right : rect.left) - start);
      const shortcut = part(id, '.hielo-menu__shortcut');
      return {
        content: Math.abs(end - start),
        text: from(part(id, '.hielo-menu__text')),
        textWidth: part(id, '.hielo-menu__text')?.width,
        shortcutEnd: shortcut && Math.abs((rtl ? shortcut.left : shortcut.right) - end),
        shortcutWidth: shortcut?.width,
      };
    };
    const check = menu.querySelector('[data-item-id="ruler"] .hielo-menu__check')!;
    const lead = menu.querySelector('[data-item-id="dark"] .hielo-menu__lead')!;
    const leadStyle = getComputedStyle(lead);
    return {
      em: parseFloat(getComputedStyle(check).fontSize),
      gap: parseFloat(getComputedStyle(check).getPropertyValue('--hielo-space-3')),
      check: check.getBoundingClientRect().width,
      lead: {
        width: lead.getBoundingClientRect().width,
        height: lead.getBoundingClientRect().height,
      },
      fill: leadStyle.backgroundColor,
      border: `${leadStyle.borderTopStyle} ${leadStyle.borderTopWidth}`,
      zoom: measure('zoom'),
      ruler: measure('ruler'),
      grid: measure('grid'),
    };
  }, popup);

for (const dir of ['ltr', 'rtl'] as const) {
  test(`decorated items keep the check's slot and place the shortcut at the end (${dir})`, async ({
    page,
  }) => {
    await page.evaluate((dir) => (document.documentElement.dir = dir), dir);
    const display = menuExample(page).getByRole('button', { name: 'Display', exact: true });
    await display.focus();
    await page.keyboard.press('ArrowDown');
    const layout = await itemLayout(page, (await display.getAttribute('aria-controls'))!);
    const near = (actual: number | undefined, expected: number, message: string) =>
      expect(actual, message).toBeCloseTo(expected, 0);
    near(layout.check, layout.em, 'the check is 1em wide');
    near(layout.zoom.text, 0, 'no check and no icon take no room');
    near(layout.ruler.text, layout.check + layout.gap, 'the check keeps its slot');
    near(
      layout.grid.text,
      layout.check + layout.gap + layout.em + layout.gap,
      'the icon follows the check',
    );
    near(layout.lead.width, layout.em, 'the swatch is 1em wide');
    near(layout.lead.height, layout.em, 'the swatch is square');
    expect(layout.fill, 'the swatch shows its colour').toBe('rgb(31, 35, 40)');
    expect(layout.border, 'the swatch has an outline').toBe('solid 1px');
    near(layout.zoom.shortcutEnd, 0, "the shortcut ends Zoom's row");
    near(layout.grid.shortcutEnd, 0, "the shortcut ends Show grid's row");
  });
}

test('in a narrow menu a long label keeps 60% of its row beside a long shortcut and wraps inside its column', async ({
  page,
}) => {
  await page.setViewportSize({ width: 208, height: 600 });
  const display = menuExample(page).getByRole('button', { name: 'Display', exact: true });
  await display.focus();
  await page.keyboard.press('ArrowDown');
  const popup = (await display.getAttribute('aria-controls'))!;
  // A layout probe on a checkbox item with an icon: the texts are the application's to choose.
  const row = await page.evaluate((popup) => {
    const item = document.querySelector(`#${popup} [data-item-id="grid"]`)!;
    const text = item.querySelector('.hielo-menu__text')!;
    const shortcut = item.querySelector('.hielo-menu__shortcut')!;
    text.textContent = 'Preferencesforthegridandruler';
    shortcut.textContent = ' Ctrl+Shift+Alt+Meta+Grave Accent';
    const column = text.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(text);
    const lines = [...range.getClientRects()];
    return {
      row: item.querySelector('.hielo-menu__label')!.getBoundingClientRect().width,
      column: column.width,
      lines: lines.length,
      outside: lines.some((line) => line.left < column.left - 1 || line.right > column.right + 1),
    };
  }, popup);
  expect(row.column, 'the label keeps 60% of what the check and icon leave').toBeGreaterThanOrEqual(
    row.row * 0.6 - 1,
  );
  expect(row.outside, "the label's text stays inside its column").toBe(false);
  expect(row.lines, 'the long label wraps').toBeGreaterThan(1);
});

for (const theme of ['light', 'dark'] as const) {
  test(`a swatch's outline is the control border colour, not a divider's (${theme})`, async ({
    page,
  }) => {
    await chooseAppearance(page, theme, 'comfortable');
    const display = menuExample(page).getByRole('button', { name: 'Display', exact: true });
    await display.focus();
    await page.keyboard.press('ArrowDown');
    const popup = (await display.getAttribute('aria-controls'))!;
    const colours = await page.evaluate((popup) => {
      const menu = document.getElementById(popup)!;
      const resolve = (token: string) => {
        const probe = menu.appendChild(document.createElement('span'));
        probe.style.color = `var(${token})`;
        const colour = getComputedStyle(probe).color;
        probe.remove();
        return colour;
      };
      return {
        outline: getComputedStyle(menu.querySelector('[data-item-id="dark"] .hielo-menu__swatch')!)
          .borderTopColor,
        control: resolve('--hielo-color-border-control'),
        divider: resolve('--hielo-color-border'),
      };
    }, popup);
    expect(colours.control, 'the control border is stronger than a divider').not.toBe(
      colours.divider,
    );
    expect(colours.outline, 'the outline is the control border colour').toBe(colours.control);
  });
}

const inkTrigger = (page: Page, ink: string) =>
  menuExample(page).getByRole('button', { name: `Ink colour, ${ink}`, exact: true });
const inkMenu = (page: Page, ink: string) =>
  menuExample(page).getByRole('menu', { name: `Ink colour, ${ink}`, exact: true });
const inkItem = (menu: Locator, ink: string) =>
  menu.getByRole('menuitemradio', { name: ink, exact: true });
const swatch = (owner: Locator) => owner.locator('.hielo-menu__swatch');

async function openBlueInk(page: Page) {
  await inkTrigger(page, 'Black').press('Enter');
  await inkItem(inkMenu(page, 'Black'), 'Blue').press('Enter');
  const trigger = inkTrigger(page, 'Blue');
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  const menu = inkMenu(page, 'Blue');
  await expect(menu).toBeVisible();
  await expect(inkItem(menu, 'Blue')).toHaveAttribute('aria-checked', 'true');
  return { trigger, menu };
}

async function expectPaint(chip: Locator, colour: string) {
  // Use the engine's own computed CSS for the independent reference, including alpha rounding.
  const reference = await chip.evaluate((node, colour) => {
    const probe = node.parentElement!.appendChild(document.createElement('span'));
    probe.style.forcedColorAdjust = 'none';
    probe.style.backgroundColor = colour;
    const paint = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return paint;
  }, colour);
  expect(reference, `valid CSS reference ${colour}`).not.toBe('rgba(0, 0, 0, 0)');
  await expect(chip).toHaveCSS('background-color', reference);
}

const lightInk = 'rgba(9, 105, 218, 0.37123456)';
const darkInk = 'rgba(108, 192, 255, 0.63987654)';

test('canonical swatches follow the nested scheme and the opposing public token', async ({
  page,
}) => {
  expect(
    await page.evaluate(() => CSS.supports('background-color', 'light-dark(black, white)')),
  ).toBe(true);
  const boundary = menuExample(page);
  await boundary.evaluate((node) => node.setAttribute('data-hielo-theme', 'dark'));
  await expect(page.locator('html')).toHaveAttribute('data-hielo-theme', 'light');
  const { trigger, menu } = await openBlueInk(page);
  const triggerChip = swatch(trigger);
  const adaptiveChip = swatch(inkItem(menu, 'Blue'));
  const fixedChip = swatch(inkItem(menu, 'Black'));
  const stringChip = swatch(inkItem(menu, 'Red'));
  const checkPaint = async (adaptive: string) => {
    await expect(menu).toBeVisible();
    await expectPaint(triggerChip, adaptive);
    await expectPaint(adaptiveChip, adaptive);
    await expectPaint(fixedChip, '#1f2328');
    await expectPaint(stringChip, '#d1242f');
  };
  await checkPaint(darkInk);
  await boundary.evaluate((node) => node.setAttribute('data-hielo-theme', 'light'));
  await checkPaint(lightInk);
  await boundary.evaluate((node) => node.style.setProperty('--hielo-color-scheme', 'dark'));
  await checkPaint(darkInk);
});

test('canonical swatches paint the light fallback with only the enhancement disabled', async ({
  page,
}) => {
  const boundary = menuExample(page);
  await boundary.evaluate((node) => node.setAttribute('data-hielo-theme', 'dark'));
  const { trigger, menu } = await openBlueInk(page);
  const chips = [swatch(trigger), swatch(inkItem(menu, 'Blue'))];
  for (const chip of chips) {
    await expectPaint(chip, darkInk);
  }

  // Exercise the shipped base declaration on the current engine.
  const removed = await page.evaluate(() => {
    let count = 0;
    for (const sheet of document.styleSheets) {
      for (const [index, rule] of Array.from(sheet.cssRules).entries()) {
        if (
          rule instanceof CSSSupportsRule &&
          rule.cssText.includes('.hielo-menu__swatch--adaptive') &&
          rule.cssText.includes('light-dark(')
        ) {
          sheet.deleteRule(index);
          count++;
          break;
        }
      }
    }
    return count;
  });
  expect(removed).toBe(1);
  for (const chip of chips) {
    await expectPaint(chip, lightInk);
  }
});

test('under forced colours a swatch keeps its colour and an outline in the text colour', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'only Chromium forces colours under emulation');
  await page.emulateMedia({ forcedColors: 'active' });
  const display = menuExample(page).getByRole('button', { name: 'Display', exact: true });
  await display.focus();
  await page.keyboard.press('ArrowDown');
  const popup = (await display.getAttribute('aria-controls'))!;
  const { fill, outline, text } = await page.evaluate((popup) => {
    const style = (selector: string) =>
      getComputedStyle(document.querySelector(`#${popup} ${selector}`)!);
    return {
      fill: style('[data-item-id="dark"] .hielo-menu__swatch').backgroundColor,
      outline: style('[data-item-id="dark"] .hielo-menu__swatch').borderTopColor,
      text: style('[data-item-id="zoom"] .hielo-menu__text').color,
    };
  }, popup);
  expect(fill, 'the swatch kept its colour').toBe('rgb(31, 35, 40)');
  expect(outline, 'the outline is the text colour').toBe(text);
  const ink = menuExample(page).getByRole('button', { name: 'Ink colour, Black', exact: true });
  const trigger = await ink.evaluate((button) => ({
    fill: getComputedStyle(button.querySelector('.hielo-menu__swatch')!).backgroundColor,
    outline: getComputedStyle(button.querySelector('.hielo-menu__swatch')!).borderTopColor,
    text: getComputedStyle(button).color,
  }));
  expect(trigger.fill, 'the trigger swatch kept its colour').toBe('rgb(31, 35, 40)');
  expect(trigger.outline, 'the trigger swatch outline is the button text colour').toBe(
    trigger.text,
  );
  await page.keyboard.press('Escape');
  await menuExample(page).evaluate((node) =>
    node.style.setProperty('--hielo-color-scheme', 'dark'),
  );
  const blue = await openBlueInk(page);
  for (const owner of [blue.trigger, inkItem(blue.menu, 'Blue')]) {
    await expectPaint(swatch(owner), darkInk);
    const textColor = await owner.evaluate((node) => getComputedStyle(node).color);
    await expect(swatch(owner)).toHaveCSS('border-top-color', textColor);
  }
});

// Icon and swatch triggers draw no text: their label names the trigger and, through it, the menu.
const bareTriggers = [
  { kind: 'icon', name: 'Pen tools', first: 'Pen' },
  { kind: 'swatch', name: 'Ink colour, Black', first: 'Black' },
];
for (const { kind, name, first } of bareTriggers) {
  test.describe(`a Menu ${kind} trigger`, () => {
    const trigger = (page: Page) => menuExample(page).getByRole('button', { name, exact: true });
    const menu = (page: Page) => menuExample(page).getByRole('menu', { name, exact: true });

    test('is named by its label through opening and closing from the keyboard', async ({
      page,
    }) => {
      await expect(trigger(page), 'the label names the trigger button').toHaveAttribute(
        'aria-expanded',
        'false',
      );
      await trigger(page).focus();
      await page.keyboard.press('Enter');
      await expect(menu(page), 'the label names the menu').toBeVisible();
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator(':focus')).toHaveAccessibleName(first);
      await page.keyboard.press('Escape');
      await expect(menu(page)).toBeHidden();
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
      await expectFocus(page, `button:${name}`);
    });

    test('opens and closes by pointer', async ({ page }) => {
      await trigger(page).click();
      await expect(menu(page), 'a click opens the menu').toBeVisible();
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
      await trigger(page).click();
      await expect(menu(page)).toBeHidden();
      await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
    });

    test('is a square at the control height with no visible text', async ({ page }) => {
      const box = (await trigger(page).boundingBox())!;
      const text = menuExample(page).getByRole('button', { name: 'Region', exact: true });
      const height = (await text.boundingBox())!.height;
      expect(Math.abs(box.width - box.height), 'icon-only trigger is square').toBeLessThan(0.5);
      expect(Math.abs(box.height - height), 'icon-only trigger at control height').toBeLessThan(
        0.5,
      );
      expect((await trigger(page).innerText()).trim(), 'icon-only trigger draws no text').toBe('');
    });
  });
}
