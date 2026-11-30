import { expect, test, type Page } from '@playwright/test';

import { pressTab } from './fixtures';

// The selection page: an item menu acting on its own item and a selection menu acting on every
// selected item, over an application-owned selection.
const example = (page: Page) => page.getByRole('region', { name: 'Selection example' });
const item = (page: Page, name: string) =>
  example(page).locator(`[role="tree"] [role="treeitem"][data-label="${name}"]`);
const selectionMenu = (page: Page) =>
  example(page).getByRole('button', { name: /^Actions for \d+ selected$/ });
const openMenu = (page: Page) => page.locator('[role="menu"]:popover-open');
const entry = (page: Page, text: string) =>
  openMenu(page).getByRole('menuitem').filter({ hasText: text });
const log = (page: Page) =>
  example(page).getByRole('list', { name: 'Callbacks' }).getByRole('listitem');
// Replaces the selection without a pointer press, so an open menu is not light-dismissed.
const press = (page: Page, name: string) =>
  example(page)
    .getByRole('button', { name, exact: true })
    .evaluate((button) => (button as HTMLButtonElement).click());

async function select(page: Page, ...names: string[]) {
  for (const name of names) {
    await item(page, name).click();
    await expect(item(page, name)).toHaveAttribute('aria-selected', 'true');
  }
}
async function expand(page: Page, name: string) {
  await item(page, name).focus();
  await page.keyboard.press('ArrowRight');
  await expect(item(page, name)).toHaveAttribute('aria-expanded', 'true');
}
async function openSelectionMenu(page: Page) {
  await selectionMenu(page).focus();
  await page.keyboard.press('Enter');
  await expect(openMenu(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/#/files/selection');
  await expect(item(page, 'Alpha')).toBeVisible();
});

test('the selection menu acts on every selected item, wherever focus is', async ({ page }) => {
  await select(page, 'Alpha', 'Beta');
  await item(page, 'Gamma').focus();
  await expect(item(page, 'Gamma')).toHaveAttribute('aria-selected', 'false');
  // The keyboard route: back from the tree past the item menu to the selection menu.
  await pressTab(page, { shift: true });
  await pressTab(page, { shift: true });
  await expect(selectionMenu(page)).toBeFocused();
  const count = example(page).locator('.hielo-tree__count');
  await expect(count).toBeVisible();
  await expect(count).toHaveText('2 selected');
  await page.keyboard.press('ArrowDown');
  await entry(page, 'Share').click();
  await expect(
    log(page).last(),
    'The selection menu must send every selected id and only those',
  ).toHaveText('share selection: Alpha, Beta; 2 loaded; complete');
});

test('the item menu acts on its own item alone and offers no bulk-only action', async ({
  page,
}) => {
  await select(page, 'Alpha', 'Beta');
  await item(page, 'Alpha').focus();
  await page.keyboard.press('Shift+F10');
  await expect(
    entry(page, 'Compare'),
    'A bulk-only action must not appear in the item menu',
  ).toHaveCount(0);
  await entry(page, 'Copy path').click();
  await item(page, 'Alpha').focus();
  await page.keyboard.press('Shift+F10');
  await entry(page, 'Share').click();
  await expect(log(page), 'An item action must act on its own item only').toHaveText([
    'copy-path row: Alpha; 1 loaded; complete',
    'share row: Alpha; 1 loaded; complete',
  ]);
  // A real right click: where the press requests the menu, its release must not dismiss it.
  await item(page, 'Beta').click({ button: 'right' });
  await expect(entry(page, 'Share')).toBeVisible();
});

test('a tree with only bulk actions has no item menu and leaves the context menu alone', async ({
  page,
}) => {
  const bulk = page.getByRole('region', { name: 'Bulk-only example' });
  const one = bulk.locator('[role="treeitem"][data-label="One"]');
  await expect(
    bulk.getByRole('button', { name: 'Actions for One' }),
    'A tree with only bulk actions must not have an item menu',
  ).toHaveCount(0);
  const prevented = await one.evaluate((element) => {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(prevented, 'A tree with only bulk actions must not take the context menu').toBe(false);
  await one.focus();
  await page.keyboard.press('Shift+F10');
  await expect(openMenu(page)).toHaveCount(0);
});

test('an empty selection disables the selection menu with its reason', async ({ page }) => {
  const trigger = example(page).getByRole('button', {
    name: 'Actions for 0 selected',
    exact: true,
  });
  await expect(trigger, 'An empty selection must disable the selection menu').toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await expect(trigger).toHaveAccessibleDescription('Select resources first');
});

test('Move… on the selection refuses a source as destination and moves the batch once', async ({
  page,
}) => {
  await select(page, 'Alpha', 'Beta');
  await item(page, 'Gamma').focus();
  // Opened by the pointer this time: the press that opens it fixes the selection.
  await selectionMenu(page).click();
  await entry(page, 'Move…').click();
  const dialog = page.getByRole('dialog', { name: 'Move' });
  await expect(
    dialog.locator('[role="treeitem"][data-label="Alpha"]'),
    'Move must refuse a selected source as a destination',
  ).toHaveAccessibleName(/Being moved/);
  await dialog.locator('[role="treeitem"][data-label="Archive"]').click();
  await dialog.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(log(page), 'Move must call onMove once with every source').toHaveText([
    'move Alpha, Beta into Archive',
  ]);
});

test('an open selection menu refuses a replaced selection until it is opened again', async ({
  page,
}) => {
  await select(page, 'Alpha', 'Beta');
  await openSelectionMenu(page);
  await press(page, 'Select Gamma and Delta');
  await expect(selectionMenu(page)).toHaveAccessibleName('Actions for 2 selected');
  await expect(
    entry(page, 'Share'),
    'An open selection action must refuse a replaced ID',
  ).toHaveAttribute('aria-disabled', 'true');
  await expect(entry(page, 'Share')).toContainText('The selection changed; open the menu again');
  // A pointer press on a refused item, past Playwright's wait for an enabled one.
  await entry(page, 'Share').click({ force: true });
  await entry(page, 'Move…').click({ force: true });
  await expect(log(page), 'An open selection action must refuse a replaced ID').toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(openMenu(page)).toHaveCount(0);
  await expect(
    selectionMenu(page),
    'Escape must return focus to the selection menu trigger',
  ).toBeFocused();
  await openSelectionMenu(page);
  await entry(page, 'Share').click({ force: true });
  await expect(log(page), 'A reopened selection menu must act on the current selection').toHaveText(
    ['share selection: Gamma, Delta; 2 loaded; complete'],
  );
});

test('an open selection menu refuses a selection cleared while it is open', async ({ page }) => {
  await select(page, 'Alpha', 'Beta');
  await openSelectionMenu(page);
  await press(page, 'Clear selection');
  await expect(selectionMenu(page)).toHaveAccessibleName('Actions for 0 selected');
  // A pointer press on a refused item, past Playwright's wait for an enabled one.
  await entry(page, 'Share').click({ force: true });
  await expect(log(page), 'An open selection action must refuse a cleared selection').toHaveCount(
    0,
  );
});

test('an unloaded selected id reaches a custom action but refuses Move…', async ({ page }) => {
  await select(page, 'Alpha');
  await example(page).getByRole('button', { name: 'Add an unloaded item', exact: true }).click();
  await expect(selectionMenu(page)).toHaveAccessibleName('Actions for 2 selected');
  await openSelectionMenu(page);
  await entry(page, 'Share').click();
  await expect(
    log(page).last(),
    'A selection action must carry an unloaded id with complete false',
  ).toHaveText('share selection: Alpha, unloaded; 1 loaded; incomplete');
  await openSelectionMenu(page);
  await expect(
    entry(page, 'Move…'),
    'Move must refuse a batch with an unloaded source',
  ).toContainText('Not every selected item is loaded');
  await entry(page, 'Move…').click({ force: true });
  await expect(page.getByRole('dialog', { name: 'Move' })).toHaveCount(0);
  await expect(log(page), 'Move must refuse a batch with an unloaded source').toHaveCount(1);
});

test('Move… on the selection leaves out an item inside a selected ancestor', async ({ page }) => {
  await expand(page, 'Alpha');
  await select(page, 'Alpha', 'Alpha one');
  await openSelectionMenu(page);
  await entry(page, 'Move…').click();
  const dialog = page.getByRole('dialog', { name: 'Move' });
  await dialog.locator('[role="treeitem"][data-label="Archive"]').click();
  await dialog.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(log(page), 'Move must drop a source inside a selected ancestor').toHaveText([
    'move Alpha into Archive',
  ]);
});

test('Move up from the item menu moves that item, not its selected ancestor', async ({ page }) => {
  await expand(page, 'Alpha');
  await select(page, 'Alpha', 'Alpha two');
  await item(page, 'Alpha two').focus();
  await page.keyboard.press('Shift+F10');
  await entry(page, 'Move up').click();
  await expect(log(page), 'Move up must move the item it was opened for').toHaveText([
    'reorder Alpha two before Alpha one',
  ]);
});

test('a selection put back while the menu is open keeps the menu refused', async ({ page }) => {
  await select(page, 'Alpha', 'Beta');
  await openSelectionMenu(page);
  await press(page, 'Select Gamma and Delta');
  await expect(entry(page, 'Share')).toHaveAttribute('aria-disabled', 'true');
  await press(page, 'Select Alpha and Beta');
  await expect(selectionMenu(page)).toHaveAccessibleName('Actions for 2 selected');
  await expect(
    entry(page, 'Share'),
    'A restored selection must not re-enable an invalidated menu',
  ).toHaveAttribute('aria-disabled', 'true');
  await entry(page, 'Share').click({ force: true });
  await expect(log(page)).toHaveCount(0);
});

test('an activation in the same moment as a selection change is refused', async ({ page }) => {
  await select(page, 'Alpha', 'Beta');
  await openSelectionMenu(page);
  // A live update and a click before the menu has re-rendered: the rendered item is still
  // enabled, so only the check at invocation stands between them.
  const replace = await example(page)
    .getByRole('button', { name: 'Select Gamma and Delta', exact: true })
    .elementHandle();
  const share = await entry(page, 'Share').elementHandle();
  await page.evaluate(
    ([button, menuItem]) => {
      (button as HTMLElement).click();
      (menuItem as HTMLElement).click();
    },
    [replace, share],
  );
  await expect(selectionMenu(page)).toHaveAccessibleName('Actions for 2 selected');
  await expect(
    log(page),
    'The check at invocation must refuse a selection changed before activation',
  ).toHaveCount(0);
});

test('an open item menu stays on its item after the item is removed', async ({ page }) => {
  await item(page, 'Gamma').focus();
  await page.keyboard.press('Shift+F10');
  await expect(openMenu(page)).toBeVisible();
  await press(page, 'Remove Gamma');
  await expect(item(page, 'Gamma')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(log(page), 'An open item menu must not act on another item').toHaveCount(0);
});

test('Move… on the selection moves a selected item inside a closed folder', async ({ page }) => {
  await expand(page, 'Alpha');
  await select(page, 'Alpha one', 'Beta');
  await item(page, 'Alpha').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(item(page, 'Alpha one')).toHaveCount(0);
  await openSelectionMenu(page);
  await expect(
    entry(page, 'Move…'),
    'Move must accept a selected source inside a closed folder',
  ).not.toHaveAttribute('aria-disabled', 'true');
  await entry(page, 'Move…').click();
  const dialog = page.getByRole('dialog', { name: 'Move' });
  await dialog.locator('[role="treeitem"][data-label="Archive"]').click();
  await dialog.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(log(page), 'Move must accept a selected source inside a closed folder').toHaveText([
    'move Alpha one, Beta into Archive',
  ]);
});

test('a pending move of the selection holds the selection menu until it settles', async ({
  page,
}) => {
  await example(page).getByRole('checkbox', { name: 'Hold moves' }).check();
  await select(page, 'Gamma', 'Delta');
  await openSelectionMenu(page);
  await entry(page, 'Move…').click();
  const dialog = page.getByRole('dialog', { name: 'Move' });
  await dialog.locator('[role="treeitem"][data-label="Archive"]').click();
  await dialog.getByRole('button', { name: 'Move', exact: true }).click();
  await expect(log(page)).toHaveText(['move Gamma, Delta into Archive']);
  await expect(
    selectionMenu(page),
    'A pending selection move must hold the selection menu',
  ).toHaveAttribute('aria-disabled', 'true');
  await expect(selectionMenu(page)).toHaveAccessibleDescription('An action is in progress');
  await example(page).getByRole('button', { name: 'Finish the move', exact: true }).click();
  await expect(selectionMenu(page)).not.toHaveAttribute('aria-disabled', 'true');
});

test('a selection menu inside a page popover acts on the selection', async ({ page }) => {
  const host = page.getByRole('region', { name: 'Popover example' });
  await host.getByRole('button', { name: 'Open the host popover', exact: true }).click();
  const tree = page.locator('#tree-host');
  await tree.locator('[role="treeitem"][data-label="Pine"]').click();
  await tree.locator('[role="treeitem"][data-label="Oak"]').click();
  await tree.getByRole('button', { name: 'Actions for 2 selected', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(
    entry(page, 'Share'),
    'A selection menu inside a page popover must act on the selection',
  ).not.toHaveAttribute('aria-disabled', 'true');
  await entry(page, 'Share').click();
  await expect(log(page)).toHaveText(['share selection: pine, oak; 2 loaded; complete']);
});

test('a drag refuses a selected source that left the view during the drag', async ({ page }) => {
  await expand(page, 'Alpha');
  await select(page, 'Alpha one', 'Beta');
  const pickup = (await item(page, 'Beta').locator('.hielo-tree__label').boundingBox())!;
  await page.mouse.move(pickup.x + 8, pickup.y + pickup.height / 2);
  await page.mouse.down();
  await page.mouse.move(pickup.x + 14, pickup.y + pickup.height / 2 + 6, { steps: 2 });
  // The application closes Alpha mid-drag; the picked-up item stays shown.
  await item(page, 'Alpha')
    .locator('button.hielo-expand')
    .evaluate((toggle) => (toggle as HTMLButtonElement).click());
  await expect(item(page, 'Alpha one')).toHaveCount(0);
  await expect(item(page, 'Beta')).toBeVisible();
  const target = (await item(page, 'Archive').boundingBox())!;
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(
    log(page),
    'A drag must refuse a selected source that is no longer shown',
  ).toHaveCount(0);
});

test('a menu closed and reopened in one task acts on the new selection', async ({ page }) => {
  await select(page, 'Alpha', 'Beta');
  await openSelectionMenu(page);
  const trigger = await selectionMenu(page).elementHandle();
  const replace = await example(page)
    .getByRole('button', { name: 'Select Gamma and Delta', exact: true })
    .elementHandle();
  await page.evaluate(
    ([button, other]) => {
      (button as HTMLElement).click();
      (other as HTMLElement).click();
      (button as HTMLElement).click();
    },
    [trigger, replace],
  );
  await expect(openMenu(page)).toBeVisible();
  await expect(
    entry(page, 'Share'),
    'A menu closed and reopened in one task must act on the new selection',
  ).not.toHaveAttribute('aria-disabled', 'true');
  await entry(page, 'Share').click();
  await expect(log(page)).toHaveText(['share selection: Gamma, Delta; 2 loaded; complete']);
});

test.describe('a remote tree', () => {
  const remote = (page: Page) => page.getByRole('region', { name: 'Remote example' });
  const remoteItem = (page: Page, name: string) =>
    remote(page).locator(`[role="treeitem"][data-label="${name}"]`);
  async function selectRemote(page: Page) {
    await remoteItem(page, 'Alpha').focus();
    await page.keyboard.press('ArrowRight');
    await remoteItem(page, 'Alpha one').click();
    await remoteItem(page, 'Beta').click();
    await expect(remoteItem(page, 'Beta')).toHaveAttribute('aria-selected', 'true');
  }
  const openRemoteMenu = async (page: Page) => {
    await remote(page).getByRole('button', { name: 'Actions for 2 selected', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(openMenu(page)).toBeVisible();
  };

  test('refuses moving a selected child kept from an earlier search', async ({ page }) => {
    await selectRemote(page);
    await remote(page).getByRole('button', { name: 'Search for e', exact: true }).click();
    await expect(remoteItem(page, 'Alpha')).toHaveCount(0);
    await openRemoteMenu(page);
    await expect(
      entry(page, 'Move…'),
      'Move must refuse a source kept from an earlier search',
    ).toContainText('Not every selected item is loaded');
  });

  test('refuses at commit a source that a search made stale while the dialog was open', async ({
    page,
  }) => {
    await selectRemote(page);
    await openRemoteMenu(page);
    await entry(page, 'Move…').click();
    const dialog = page.getByRole('dialog', { name: 'Move' });
    await dialog.locator('[role="treeitem"][data-label="Archive"]').click();
    await remote(page)
      .getByRole('button', { name: 'Search for e', exact: true })
      .evaluate((button) => (button as HTMLButtonElement).click());
    await expect(remoteItem(page, 'Alpha')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Move', exact: true }).click();
    await expect(
      log(page),
      'Move must recheck at commit that every source is still current',
    ).toHaveCount(0);
  });
});
