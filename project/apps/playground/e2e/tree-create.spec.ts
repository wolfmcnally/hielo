import { expect, test, type Locator, type Page } from '@playwright/test';

import { expectFocus, pressTab } from './fixtures';

// The inline create page: drafts under a parent or the root, commands the page can hold,
// publish early, fail or resolve with an id it never lists.
const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const local = (page: Page) => region(page, 'Create example');
const item = (scope: Locator, name: string) =>
  scope.locator(`[role="tree"] [role="treeitem"][data-label="${name}"]`);
const draft = (scope: Locator) => scope.locator('[role="tree"] [data-item-draft]');
const field = (scope: Locator, name: string) => scope.getByRole('textbox', { name, exact: true });
const commands = (page: Page) =>
  region(page, 'Create controls').getByRole('list', { name: 'Commands' }).getByRole('listitem');
// Settles a held command or changes the page's state without moving focus.
const press = (scope: Locator | Page, name: string) =>
  scope
    .getByRole('button', { name, exact: true })
    .evaluate((button) => (button as HTMLButtonElement).click());
const holdCommands = (page: Page) =>
  region(page, 'Create controls').getByRole('checkbox', { name: 'Hold commands' }).check();
const focusOnBody = (page: Page) =>
  page.evaluate(() => document.activeElement === null || document.activeElement === document.body);

test.beforeEach(async ({ page }) => {
  await page.goto('/#/files/create');
});

test.describe('ResourceTree inline create', () => {
  test('creates the first folder of an empty tree in place of its empty state', async ({
    page,
  }) => {
    const scope = region(page, 'Empty create example');
    await expect(scope.getByText('No resources')).toBeVisible();
    await press(scope, 'New first folder');
    const name = field(scope, 'New item');
    await expect(
      name,
      'The empty tree must show the create field in place of its empty state',
    ).toBeFocused();
    await expect(scope.getByText('No resources')).toHaveCount(0);
    await expect(draft(scope)).toHaveAttribute('aria-level', '1');
    await name.fill('Projects');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'treeitem:Projects');
    await expect(item(scope, 'Projects')).toHaveAttribute('aria-level', '1');
    await expect(draft(scope)).toHaveCount(0);
    await expect(commands(page)).toHaveText(['create Projects in the top level']);
  });

  test('a leaf keeps the same saving field while its first child is published early, then opens on it', async ({
    page,
  }) => {
    await holdCommands(page);
    await item(local(page), 'notes').focus();
    await press(local(page), 'New folder');
    const name = field(local(page), 'New item in notes');
    await expect(name).toBeFocused();
    await expect(item(local(page), 'notes')).toHaveAttribute('aria-expanded', 'true');
    await name.fill('drafts');
    await page.keyboard.press('Enter');
    await expect(name).toHaveAttribute('readonly', '');
    await press(page, 'Publish the record');
    // The published child is not shown yet; the read-only field is the same one.
    await expect(
      name,
      'A leaf must keep its saving draft while its first child is published',
    ).toHaveValue('drafts');
    await expect(name).toHaveAttribute('readonly', '');
    await expect(name).toBeFocused();
    await press(page, 'Resolve the command');
    await expect(
      item(local(page), 'drafts'),
      'A leaf must open for its first child at hand-off',
    ).toHaveAttribute('aria-level', '2');
    await expectFocus(page, 'treeitem:drafts');
    await expect(item(local(page), 'notes')).toHaveAttribute('aria-expanded', 'true');
    await expect(commands(page)).toHaveText(['create drafts in notes']);
  });

  test('a leaf whose owner refuses to open it ends the draft at hand-off with focus on the leaf', async ({
    page,
  }) => {
    await local(page).getByRole('checkbox', { name: 'Refuse expansion' }).check();
    await item(local(page), 'notes').focus();
    await press(local(page), 'New folder');
    await field(local(page), 'New item in notes').fill('drafts');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'treeitem:notes');
    await expect(draft(local(page))).toHaveCount(0);
    await expect(item(local(page), 'notes')).toHaveAttribute('aria-expanded', 'false');
    await expect(commands(page)).toHaveText(['create drafts in notes']);
  });

  test("the item's New folder opens its collapsed branch with the draft first among its children", async ({
    page,
  }) => {
    await item(local(page), 'src').focus();
    await page.keyboard.press('Shift+F10');
    await page.getByRole('menuitem', { name: 'New folder', exact: true }).click();
    const name = field(local(page), 'New item in src');
    await expect(name).toBeFocused();
    await expect(item(local(page), 'src')).toHaveAttribute('aria-expanded', 'true');
    const row = draft(local(page));
    await expect(row).toHaveAttribute('aria-level', '2');
    await expect(row).toHaveAttribute('aria-posinset', '1');
    await expect(row).toHaveAttribute('aria-setsize', '3');
    await expect(
      item(local(page), 'lib'),
      'Siblings after the draft must move one position down',
    ).toHaveAttribute('aria-posinset', '2');
    await expect(item(local(page), 'test')).toHaveAttribute('aria-posinset', '3');
    await expect(item(local(page), 'test')).toHaveAttribute('aria-setsize', '3');
    await expect(row.locator('xpath=..')).toHaveAttribute('role', 'none');
    // The draft sits in its parent's own group.
    const group = await row.evaluate((element) => element.closest('[role="group"]')?.id);
    await expect(item(local(page), 'src')).toHaveAttribute('aria-owns', group ?? 'none');
    await name.fill('bin');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'treeitem:bin');
    await expect(item(local(page), 'bin')).toHaveAttribute('aria-level', '2');
    await expect(item(local(page), 'lib')).toHaveAttribute('aria-setsize', '3');
  });

  test('an invalid name sends nothing; the corrected name is one command for the original parent', async ({
    page,
  }) => {
    await holdCommands(page);
    await item(local(page), 'docs').focus();
    await press(local(page), 'New folder');
    const name = field(local(page), 'New item in docs');
    await expect(name).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(commands(page), 'An invalid name must issue no command').toHaveCount(0);
    await expect(name).toHaveAccessibleDescription('Enter a name');
    await name.fill('guide');
    await page.keyboard.press('Enter');
    await expect(name).toHaveAccessibleDescription('guide already exists here');
    await expect(commands(page)).toHaveCount(0);
    // Selection and focus move elsewhere; the error keeps the draft.
    await item(local(page), 'readme').click();
    await expect(item(local(page), 'readme')).toHaveAttribute('aria-selected', 'true');
    await expect(name).toBeVisible();
    // Right from the parent reaches the draft: its branch counts as open.
    await item(local(page), 'docs').focus();
    await expect(item(local(page), 'docs')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(name).toBeFocused();
    await name.fill('manual');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(name).toHaveAttribute('readonly', '');
    await item(local(page), 'src').click();
    await press(page, 'Resolve the command');
    await expect(item(local(page), 'manual')).toHaveAttribute('aria-level', '2');
    await expect(
      commands(page),
      'The corrected name must issue exactly one command, for the original parent',
    ).toHaveText(['create manual in docs']);
    // Focus had left the draft, so it stays where it went.
    await expectFocus(page, 'treeitem:src');
  });

  test('a record published in the same task as the result is focused', async ({ page }) => {
    await holdCommands(page);
    await press(local(page), 'New top-level folder');
    await field(local(page), 'New item').fill('assets');
    await page.keyboard.press('Enter');
    await press(page, 'Resolve the command');
    await expectFocus(page, 'treeitem:assets');
    await expect(item(local(page), 'assets')).toHaveAttribute('aria-level', '1');
  });

  test('a collapse while the command is pending ends the draft; the command still runs once', async ({
    page,
  }) => {
    await holdCommands(page);
    await item(local(page), 'src').focus();
    await press(local(page), 'New folder');
    const name = field(local(page), 'New item in src');
    await name.fill('tools');
    await page.keyboard.press('Enter');
    await expect(name).toHaveAttribute('readonly', '');
    await press(local(page), 'Collapse src');
    await expect(draft(local(page))).toHaveCount(0);
    await expectFocus(page, 'treeitem:src');
    await press(page, 'Resolve the command');
    await expect(
      item(local(page), 'src'),
      'A collapse while pending must end the draft, not reopen the branch',
    ).toHaveAttribute('aria-expanded', 'false');
    await expect(commands(page)).toHaveText(['create tools in src']);
    await expectFocus(page, 'treeitem:src');
  });

  test('a failed command keeps the draft editable with its message; a retry settles it', async ({
    page,
  }) => {
    await holdCommands(page);
    await press(local(page), 'New top-level folder');
    const name = field(local(page), 'New item');
    await name.fill('cache');
    await page.keyboard.press('Enter');
    await press(page, 'Fail the command');
    await expect(name).toHaveAccessibleDescription('The server refused the name');
    await expect(name, 'A failed command must leave the draft editable').not.toHaveAttribute(
      'readonly',
      '',
    );
    await expect(name).toBeFocused();
    await page.keyboard.press('Enter');
    await press(page, 'Resolve the command');
    await expectFocus(page, 'treeitem:cache');
    await expect(draft(local(page))).toHaveCount(0);
    await expect(commands(page)).toHaveText([
      'create cache in the top level',
      'create cache in the top level',
    ]);
  });

  test('Escape and leaving the field cancel the draft', async ({ page }) => {
    await item(local(page), 'docs').focus();
    await press(local(page), 'New folder');
    await expect(field(local(page), 'New item in docs')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(draft(local(page))).toHaveCount(0);
    await expectFocus(page, 'treeitem:docs');

    await press(local(page), 'New folder');
    await expect(field(local(page), 'New item in docs')).toBeFocused();
    await item(local(page), 'readme').click();
    await expect(draft(local(page))).toHaveCount(0);
    await expect(commands(page)).toHaveCount(0);

    // An empty tree returns focus to where the create started.
    const empty = region(page, 'Empty create example');
    const start = empty.getByRole('button', { name: 'New first folder', exact: true });
    await start.focus();
    await page.keyboard.press('Enter');
    await expect(field(empty, 'New item')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(empty.getByText('No resources')).toBeVisible();
    await expect(
      start,
      'Escape in an empty tree must return focus to where the create started',
    ).toBeFocused();
  });

  test('a create replaces an open rename, and its field is the tree’s one Tab stop', async ({
    page,
  }) => {
    await holdCommands(page);
    await item(local(page), 'docs').focus();
    await page.keyboard.press('F2');
    await expect(field(local(page), 'Rename docs')).toBeFocused();
    await press(local(page), 'New top-level folder');
    const name = field(local(page), 'New item');
    await expect(name).toBeFocused();
    await expect(field(local(page), 'Rename docs')).toHaveCount(0);
    await expect(item(local(page), 'docs')).toHaveAttribute('data-label', 'docs');
    // The rename's late blur did not end the create.
    await expect(draft(local(page)), 'A replaced rename must not end the create').toHaveCount(1);

    const vanishing = local(page).getByRole('button', { name: 'Vanishing button', exact: true });
    // With an error, focus leaves and comes back in one step each way.
    await page.keyboard.press('Enter');
    await expect(name).toHaveAccessibleDescription('Enter a name');
    await pressTab(page);
    await expect(
      vanishing,
      "Tab from the open field must leave the tree: it is the tree's one Tab stop",
    ).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(name).toBeFocused();
    // While saving, too.
    await name.fill('media');
    await page.keyboard.press('Enter');
    await expect(name).toHaveAttribute('readonly', '');
    await pressTab(page);
    await expect(vanishing).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(name).toBeFocused();
    // Focus taken by a control that then goes away is not the draft's to move.
    await pressTab(page);
    await page.keyboard.press('Enter');
    await expect(vanishing).toHaveCount(0);
    await press(page, 'Resolve the command');
    await expect(item(local(page), 'media')).toBeVisible();
    expect(
      await focusOnBody(page),
      'Focus taken by a removed control must not be moved by the hand-off',
    ).toBe(true);
  });

  test('a virtual tree measures its first-rendered rows before the first scroll', async ({
    page,
  }) => {
    const scope = region(page, 'Virtual create example');
    const tree = scope.getByRole('tree');
    await expect(item(scope, 'Folder 1')).toBeVisible();
    // Rows are 40px against the 32px estimate. With no other interaction, scrolling moves the
    // window past Folder 2 (Folder 1, the tabbable row, stays) and renders Folder 5 where the
    // four measured rows above it end.
    await tree.evaluate((element) => {
      element.scrollTop = 152;
    });
    await expect(item(scope, 'Folder 2'), 'The scroll must move the window').toHaveCount(0);
    const top = () =>
      tree.evaluate((element) => {
        const row = element.querySelector('[role="treeitem"][data-label="Folder 5"]');
        if (row === null) {
          return undefined;
        }
        const origin = element.getBoundingClientRect().top - element.scrollTop;
        return Math.round(row.getBoundingClientRect().top - origin);
      });
    await expect
      .poll(top, { message: 'Folder 5 must start below four measured 40px rows' })
      .toBe(160);
  });

  test('a virtual tree without overscan measures the tall saving draft and keeps it mounted out of view', async ({
    page,
  }) => {
    await holdCommands(page);
    const scope = region(page, 'Virtual create example');
    const tree = scope.getByRole('tree');
    // Scrolls to `offset` and, after the next frames, says whether the row is rendered
    // (undefined when the scroll did not hold).
    const shownAt = (offset: number, label: string) =>
      tree.evaluate(
        async (element, [at, name]) => {
          element.scrollTop = Number(at);
          for (let frame = 0; frame < 3; frame += 1) {
            await new Promise(requestAnimationFrame);
          }
          return Math.abs(element.scrollTop - Number(at)) > 1
            ? undefined
            : element.querySelector(`[role="treeitem"][data-label="${name}"]`) !== null;
        },
        [offset, label],
      );
    // The draft here is 240px tall, far from the 32px estimate. At this offset, Folder 12 is
    // shown only when the draft above it is measured; without the draft it is far below.
    const offset = 600;
    await expect.poll(() => shownAt(offset, 'Folder 12')).toBe(false);
    await press(scope, 'New virtual folder');
    const name = field(scope, 'New item');
    await expect(name).toBeFocused();
    await name.fill('zeta');
    await page.keyboard.press('Enter');
    await expect(name).toHaveAttribute('readonly', '');
    await expect
      .poll(() => shownAt(offset, 'Folder 12'), {
        message: 'The tall draft must be measured: Folder 12 shows at the same offset',
      })
      .toBe(true);
    await expect(name).toBeAttached();
    await tree.evaluate((element) => {
      element.scrollTop = 0;
    });
    await expect(name).toBeVisible();
    await expect(name).toHaveValue('zeta');
    await expect(name).toHaveAttribute('readonly', '');
    await press(page, 'Resolve the command');
    await expect(item(scope, 'zeta')).toHaveAttribute('aria-posinset', '1');
    await expect(draft(scope)).toHaveCount(0);
  });

  test('a validator that changes the tree leaves no command', async ({ page }) => {
    await item(local(page), 'src').focus();
    await press(local(page), 'New folder');
    await field(local(page), 'New item in src').fill('collapse');
    await page.keyboard.press('Enter');
    await expect(draft(local(page))).toHaveCount(0);
    await expect(item(local(page), 'src')).toHaveAttribute('aria-expanded', 'false');
    await expect(
      commands(page),
      'A validator that ends the draft must leave no command',
    ).toHaveCount(0);

    await item(local(page), 'docs').focus();
    await press(local(page), 'New folder');
    await field(local(page), 'New item in docs').fill('restart');
    await page.keyboard.press('Enter');
    await expect(
      field(local(page), 'New item'),
      'A create started from the validator must keep its field',
    ).toBeVisible();
    await expect(field(local(page), 'New item')).not.toHaveAttribute('aria-invalid', 'true');
    // The announcer writes a message 100ms after it is given: wait past that before saying none came.
    await page.waitForTimeout(300);
    await expect(
      local(page).locator('.hielo-tree [aria-live="assertive"]'),
      'A replaced edit must not announce its stale validation message',
    ).not.toContainText('restart is reserved');
    await expect(
      commands(page),
      'A validator that starts another create must leave no command',
    ).toHaveCount(0);
  });

  test('a branch collapsed after it first opened ends a leaf’s draft; the result does not reopen it', async ({
    page,
  }) => {
    await holdCommands(page);
    await item(local(page), 'notes').focus();
    await press(local(page), 'New folder');
    await field(local(page), 'New item in notes').fill('drafts');
    await page.keyboard.press('Enter');
    await press(page, 'Publish the record');
    await press(local(page), 'Expand notes');
    await expect(item(local(page), 'drafts')).toBeVisible();
    await expect(draft(local(page))).toHaveCount(1);
    await press(local(page), 'Collapse notes');
    await expect(
      draft(local(page)),
      'A collapse after the branch first opened must end the leaf’s draft',
    ).toHaveCount(0);
    await press(page, 'Resolve the command');
    await expect(
      item(local(page), 'notes'),
      'A collapse after the branch opened must end the draft; the result must not reopen it',
    ).toHaveAttribute('aria-expanded', 'false');
    await expect(commands(page)).toHaveText(['create drafts in notes']);
  });

  test('focus that left for a removed control is not pulled back by a collapse in the same task', async ({
    page,
  }) => {
    await holdCommands(page);
    await item(local(page), 'src').focus();
    await press(local(page), 'New folder');
    await field(local(page), 'New item in src').fill('tools');
    await page.keyboard.press('Enter');
    await expect(field(local(page), 'New item in src')).toHaveAttribute('readonly', '');
    await local(page).evaluate((section) => {
      const outside = [...section.querySelectorAll('button')].find(
        (button) => button.textContent?.trim() === 'Vanishing button',
      )!;
      outside.focus();
      outside.remove();
      [...section.querySelectorAll('button')]
        .find((button) => button.textContent?.trim() === 'Collapse src')!
        .click();
    });
    await expect(draft(local(page))).toHaveCount(0);
    await page.evaluate(() => new Promise(requestAnimationFrame));
    expect(
      await focusOnBody(page),
      'A collapse after focus left for a removed control must not pull focus into the tree',
    ).toBe(true);
    // The command fails after its draft ended: only the announcement says so, assertively.
    await press(page, 'Fail the command');
    await expect(local(page).locator('.hielo-tree [aria-live="assertive"]')).toContainText(
      'The server refused the name',
    );
    expect(await focusOnBody(page)).toBe(true);
  });

  test('a rename whose field is hidden by a collapse leaves the tree reachable with Tab', async ({
    page,
  }) => {
    await holdCommands(page);
    await item(local(page), 'docs').focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'treeitem:guide');
    await page.keyboard.press('F2');
    const name = field(local(page), 'Rename guide');
    await name.fill('handbook');
    await page.keyboard.press('Enter');
    await expect(name).toHaveAttribute('readonly', '');
    await press(local(page), 'Collapse docs');
    await expect(name).toHaveCount(0);
    await local(page).getByRole('button', { name: 'Vanishing button', exact: true }).focus();
    await pressTab(page, { shift: true });
    await expect(
      local(page).locator('[role="tree"] [role="treeitem"]:focus'),
      "With the rename's field hidden, the tree must keep a Tab stop",
    ).toHaveCount(1);
    // Reopened, the rename's new field is its own: focus that leaves it for a control that then
    // goes away is not pulled back when the rename settles.
    await item(local(page), 'docs').focus();
    await page.keyboard.press('ArrowRight');
    await expect(name).toBeVisible();
    await name.focus();
    await pressTab(page);
    const vanishing = local(page).getByRole('button', { name: 'Vanishing button', exact: true });
    await expect(vanishing).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(vanishing).toHaveCount(0);
    await press(page, 'Resolve the command');
    await expect(item(local(page), 'handbook')).toBeVisible();
    await page.evaluate(() => new Promise(requestAnimationFrame));
    expect(
      await focusOnBody(page),
      'A rename settling after focus left its reopened field must not pull focus back',
    ).toBe(true);
  });

  test('a remote create hands off through a held refresh of the listing', async ({ page }) => {
    await holdCommands(page);
    const scope = region(page, 'Remote create example');
    await expect(item(scope, 'alpha')).toBeVisible();
    await scope.getByRole('checkbox', { name: 'Hold loads' }).check();
    await press(scope, 'New remote folder');
    const name = field(scope, 'New item');
    await name.fill('gamma');
    await page.keyboard.press('Enter');
    // The command stores the record and refreshes the listing, which is held.
    await press(page, 'Publish the record');
    await expect(scope.getByRole('tree')).toHaveAttribute('aria-busy', 'true');
    await expect(
      name,
      'A held refresh of the shown first page must keep the draft',
    ).toHaveAttribute('readonly', '');
    await press(scope, 'Release the load');
    await expect(item(scope, 'gamma')).toBeVisible();
    await expect(name).toBeFocused();
    await press(page, 'Resolve the command');
    await expectFocus(page, 'treeitem:gamma');
    await expect(draft(scope)).toHaveCount(0);
  });

  test('a remote id that is never listed ends the draft and frees the tree for another edit', async ({
    page,
  }) => {
    const scope = region(page, 'Remote create example');
    await expect(item(scope, 'alpha')).toBeVisible();
    await scope.getByRole('checkbox', { name: 'Lose new records' }).check();
    await press(scope, 'New remote folder');
    await field(scope, 'New item').fill('ghost');
    await page.keyboard.press('Enter');
    await expect(draft(scope)).toHaveCount(0);
    await expectFocus(page, 'treeitem:alpha');
    await expect(item(scope, 'ghost')).toHaveCount(0);
    await press(scope, 'New remote folder');
    await expect(field(scope, 'New item')).toBeFocused();
  });
});
