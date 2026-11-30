import { expect, test, type Page } from '@playwright/test';

import { pressTab, tabKey } from './fixtures';

const operand = (value: string) => ({
  kind: 'compare',
  property: 'type',
  operator: '=',
  value,
});
const grouped = (second = 'csv', sibling = 'png') => ({
  kind: 'or',
  operands: [
    { kind: 'and', operands: [operand('csv')] },
    { kind: 'or', operands: [operand(second), operand(sibling)] },
  ],
});
const query = async (page: Page) =>
  JSON.parse((await page.getByTestId('applied-query').textContent()) ?? '{}');
const filter = async (page: Page) => (await query(page)).filter;
const group = (page: Page, index: number) =>
  page.getByRole('list', { name: new RegExp(`^Filter group ${index} `) });
const editor = (page: Page) => page.getByRole('dialog', { name: 'Edit filter' });

async function openGroupPresentation(page: Page) {
  await page.goto('/#/table/composed');
  await page.getByRole('button', { name: 'Apply nested type and size groups' }).click();
  await expect(group(page, 1)).toBeVisible();
  return page.getByRole('combobox', { name: 'Filter group presentation' });
}

test('collapsed groups disclose values and keep keyboard order for group operations', async ({
  page,
}) => {
  const mode = await openGroupPresentation(page);
  const expression = page.locator('#filter-expression');
  const accepted = await expression.textContent();
  await mode.selectOption('collapsed');

  const first = page.locator('summary').filter({ hasText: /^Filter group 1 \(and\)$/ });
  const nested = page.locator('summary').filter({ hasText: /^Filter group 1\.1 \(or\)$/ });
  const second = page.locator('summary').filter({ hasText: /^Filter group 2 \(or\)$/ });
  const csv = page.getByRole('button', { name: 'Edit filter Type is csv', exact: true });
  await expect(first, 'A collapsed group has no keyboard disclosure').toBeVisible();
  await expect(second).toBeVisible();
  await expect(nested).toBeHidden();
  await expect(csv).toBeHidden();
  await first.press('Enter');
  await expect(first).toBeFocused();
  await expect(nested).toBeVisible();
  await nested.press('Space');
  await expect(nested).toBeFocused();
  await expect(csv).toBeVisible();

  await second.press('Enter');
  await expect(second).toBeFocused();
  await pressTab(page);
  await expect(removeGroup(page, 2)).toBeFocused();
  await pressTab(page);
  await expect(ungroup(page, 2)).toBeFocused();
  await pressTab(page);
  await expect(
    group(page, 2).getByRole('button', { name: 'Edit filter Type is json' }),
  ).toBeFocused();

  await second.press('Enter');
  await expect(second).toBeFocused();
  await expect(group(page, 2)).toBeHidden();
  await pressTab(page);
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
  expect(await expression.textContent()).toBe(accepted);
});

test('read-only groups retain labels and values and yield focus from a removed editor', async ({
  page,
}) => {
  const mode = await openGroupPresentation(page);
  const expression = page.locator('#filter-expression');
  const accepted = await expression.textContent();
  const nested = page.getByRole('list', { name: 'Filter group 1.1 (or)', exact: true });
  const csv = nested.getByRole('button', { name: 'Edit filter Type is csv', exact: true });
  await csv.press('Enter');
  await expect(editor(page).locator(':focus')).toHaveCount(1);
  // Switch as an app-driven update without moving focus with the demo control.
  await mode.evaluate((control: HTMLSelectElement) => {
    control.value = 'read-only';
    control.dispatchEvent(new Event('change', { bubbles: true }));
  });

  const filters = page.getByRole('list', { name: 'Filters', exact: true });
  await expect(filters, 'Read-only groups lost focus after closing the editor').toBeFocused();
  await expect(editor(page)).toHaveCount(0);
  await expect(nested.getByText('Type is csv', { exact: true })).toBeVisible();
  await expect(nested.getByText('Type is png', { exact: true })).toBeVisible();
  await expect(group(page, 2).getByText('Type is json', { exact: true })).toBeVisible();
  await expect(filters.getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Edit group order and joins' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Clear filters' })).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Filter objects' })).toHaveCount(0);
  expect(await expression.textContent()).toBe(accepted);

  await mode.selectOption('expanded');
  await removeGroup(page, 2).press(tabKey(page));
  await expect(ungroup(page, 2)).toBeFocused();
  await expect(csv).toBeVisible();
});

async function open(page: Page) {
  await page.goto('/#/table/controlled');
  await page.getByRole('checkbox', { name: 'Declare a Type filter' }).check();
  await page.getByRole('button', { name: 'Apply a grouped filter' }).click();
  await expect(group(page, 2)).toBeVisible();
}

async function openSecondComparison(page: Page) {
  const trigger = group(page, 2).getByRole('button', { name: /Edit filter Type is csv/ });
  await trigger.press('Enter');
  await expect(editor(page)).toBeVisible();
  // Opening finishes when focus moves into the editor; act only after it has.
  await expect(editor(page).locator(':focus')).toHaveCount(1);
  return trigger;
}

test('controlled grouped replacement changes only the exact duplicate occurrence', async ({
  page,
}) => {
  await open(page);
  const first = group(page, 1).getByRole('button', { name: /Edit filter Type is csv/ });
  await expect(first).toBeVisible();
  await expect(group(page, 2).getByRole('button', { name: /Remove filter/ })).toHaveCount(2);
  await expect(page.getByRole('combobox', { name: 'Filter Controlled objects' })).toBeEditable();

  await page.getByRole('radio', { name: 'Decline changes' }).check();
  const second = await openSecondComparison(page);
  await editor(page).getByLabel('Value').selectOption('json');
  await editor(page).getByRole('button', { name: 'Apply' }).click();
  await expect(editor(page)).toHaveCount(0);
  await expect(second).toBeFocused();
  expect(await filter(page)).toEqual(grouped());

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await openSecondComparison(page);
  await editor(page).getByLabel('Value').selectOption('json');
  await editor(page).getByRole('button', { name: 'Apply' }).click();
  await expect(
    group(page, 2).getByRole('button', { name: /Edit filter Type is json/ }),
  ).toBeFocused();
  await expect(first).toBeVisible();
  expect(await filter(page)).toEqual(grouped('json'));
});

test('an accepted sibling update retires the draft and restores its surviving trigger', async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('button', { name: 'Schedule grouped update' }).click();
  const second = await openSecondComparison(page);
  await editor(page).getByLabel('Value').selectOption('log');
  await page.clock.fastForward(1000);
  await expect(editor(page)).toHaveCount(0);
  await expect(second).toBeFocused();
  expect(await filter(page)).toEqual(grouped('csv', 'json'));
});

test('an unsupported accepted filter restores to Clear filters if it displaced the edit', async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('button', { name: 'Schedule custom update' }).click();
  await openSecondComparison(page);
  await editor(page).getByLabel('Value').focus();
  await page.clock.fastForward(1000);
  await expect(editor(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Remove filter Custom filter' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
  const input = page.getByRole('combobox', { name: 'Filter Controlled objects' });
  await expect(input).toBeDisabled();
  await expect(input).toHaveAccessibleDescription('Remove the custom filter to add filters');
});

test('an external update does not take focus back after the user moved it', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('button', { name: 'Schedule custom update' }).click();
  await openSecondComparison(page);
  const outside = page.getByRole('radio', { name: 'Decline changes' });
  // Focus directly: a click does not focus a radio in WebKit on macOS (see clickFocusesButtons).
  await outside.focus();
  await expect(outside).toBeFocused();
  await page.clock.fastForward(1000);
  await expect(page.getByRole('button', { name: 'Remove filter Custom filter' })).toBeVisible();
  await expect(outside).toBeFocused();
});

const remove = (page: Page, index: number, value: string) =>
  group(page, index).getByRole('button', { name: `Remove filter Type is ${value}` });
const afterRemoving = (remaining: string) => ({
  kind: 'or',
  operands: [
    { kind: 'and', operands: [operand('csv')] },
    { kind: 'or', operands: [operand(remaining)] },
  ],
});

for (const [value, remaining] of [
  ['csv', 'png'],
  ['png', 'csv'],
] as const) {
  test(`keyboard removal of ${value} preserves the singleton and focuses its neighbor`, async ({
    page,
  }) => {
    await open(page);
    const trigger = remove(page, 2, value);
    await trigger.press('Enter');
    await expect(trigger).toHaveCount(0);
    expect(await filter(page)).toEqual(afterRemoving(remaining));
    const groupOne = remove(page, 1, 'csv');
    await expect(groupOne).toHaveAccessibleDescription('Keep at least one filter in this group');
    const neighboring = group(page, 2).getByRole('button', {
      name: `Edit filter Type is ${remaining}`,
    });
    await expect(neighboring).toBeFocused();
    const last = remove(page, 2, remaining);
    await expect(last).toBeDisabled();
    await expect(last).toHaveAccessibleDescription('Keep at least one filter in this group');
    await last.press('Enter');
    await expect(last).toBeFocused();
    expect(await filter(page)).toEqual(afterRemoving(remaining));
  });
}

test('a refused removal retains focus and an unrelated accepted update does not recover it', async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await page.getByRole('button', { name: 'Schedule grouped update' }).click();
  const trigger = remove(page, 2, 'csv');
  await trigger.press('Enter');
  await expect(trigger).toBeFocused();
  expect(await filter(page)).toEqual(grouped());
  await page.clock.fastForward(1000);
  await expect(remove(page, 2, 'json')).toBeVisible();
  await expect(trigger).toBeFocused();
  expect(await filter(page)).toEqual(grouped('csv', 'json'));
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: 'Filter removed: Type is csv' }),
  ).toHaveCount(0);
});

test('a delayed accepted removal recovers focus and announces after acceptance', async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('radio', { name: 'Apply changes late' }).check();
  const trigger = remove(page, 2, 'csv');
  const announcement = page
    .locator('[aria-live="polite"]')
    .filter({ hasText: 'Filter removed: Type is csv' });
  await trigger.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(announcement).toHaveCount(0);
  expect(await filter(page)).toEqual(grouped());
  await page.clock.runFor(350);
  await expect(
    group(page, 2).getByRole('button', { name: 'Edit filter Type is png' }),
  ).toBeFocused();
  await expect(announcement).toHaveCount(1);
  expect(await filter(page)).toEqual(afterRemoving('png'));
});

test('delayed acceptance does not reclaim focus after the user moved away', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('radio', { name: 'Apply changes late' }).check();
  const trigger = remove(page, 2, 'csv');
  await trigger.press('Enter');
  await expect(trigger).toBeFocused();
  const outside = page.getByRole('checkbox', { name: 'Enable pins' });
  await outside.focus();
  await page.clock.fastForward(200);
  await expect(trigger).toHaveCount(0);
  await expect(outside).toBeFocused();
  expect(await filter(page)).toEqual(afterRemoving('png'));
});

const repeated = { kind: 'and', operands: [operand('csv')] };
const middle = { kind: 'or', operands: [operand('png')] };
const repeatedRoot = { kind: 'or', operands: [repeated, middle, repeated] };
const removeGroup = (page: Page, index: number) =>
  page.getByRole('button', { name: `Remove filter group ${index}`, exact: true });
const ungroup = (page: Page, index: number) =>
  page.getByRole('button', { name: `Ungroup filter group ${index}`, exact: true });

test('keyboard ungroup keeps the comparisons and restores focus only on acceptance', async ({
  page,
}) => {
  await open(page);
  const rows = page.getByRole('grid', { name: 'Controlled objects' }).getByRole('rowheader');
  const before = await rows.allTextContents();
  expect(before.length).toBeGreaterThan(1);
  await expect(ungroup(page, 1)).toHaveCount(0);

  await page.getByRole('radio', { name: 'Decline changes' }).check();
  const trigger = ungroup(page, 2);
  await expect(trigger).toBeVisible();
  await removeGroup(page, 2).press(tabKey(page));
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(trigger).toBeFocused();
  expect(await filter(page)).toEqual(grouped());

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await removeGroup(page, 2).press(tabKey(page));
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(group(page, 2)).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Edit filter Type is csv', exact: true }).nth(1),
  ).toBeFocused();
  expect(await filter(page)).toEqual({
    kind: 'or',
    operands: [grouped().operands[0], operand('csv'), operand('png')],
  });
  expect(await rows.allTextContents()).toEqual(before);
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: 'Filter group 2 ungrouped' }),
  ).toHaveCount(1);
});

test('typing appends a comparison to the accepted outer join and resets the page on acceptance', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Apply repeated groups' }).click();
  const input = page.getByRole('combobox', { name: 'Filter Controlled objects' });
  await expect(input).toBeEditable();
  await page.getByRole('button', { name: 'Page 2', exact: true }).click();
  const baseline = await query(page);
  expect(baseline.filter).toEqual(repeatedRoot);
  expect(baseline.page).toEqual({ kind: 'offset', index: 2, size: 10 });

  const typeComparison = async (value: string) => {
    await input.fill(`Type is ${value}`);
    await input.press('Enter');
    await expect(input).toHaveValue('');
  };

  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await typeComparison('json');
  expect(await query(page)).toEqual(baseline);

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await typeComparison('json');
  const operands = [...repeatedRoot.operands, operand('json')];
  expect(await query(page)).toEqual({
    ...baseline,
    filter: { kind: 'or', operands },
    page: { ...baseline.page, index: 1 },
  });

  await page.getByRole('button', { name: 'Edit group order and joins' }).press('Enter');
  const root = page.getByRole('combobox', { name: 'Root join' });
  await root.focus();
  await root.selectOption('and');
  await expect(root).toHaveValue('and');
  await typeComparison('csv');
  expect(await filter(page)).toEqual({ kind: 'and', operands: [...operands, operand('csv')] });
});

test('whole-group removal applies only the selected repeated occurrence', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Apply repeated groups' }).click();
  const first = removeGroup(page, 1);
  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await first.press('Enter');
  await expect(first).toBeFocused();
  expect(await filter(page)).toEqual(repeatedRoot);

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await first.press('Enter');
  await expect(
    group(page, 1).getByRole('button', { name: 'Edit filter Type is png' }),
  ).toBeVisible();
  await expect(first).toBeFocused();
  expect(await filter(page)).toEqual({ kind: 'or', operands: [middle, repeated] });
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: 'Filter group 1 removed' }),
  ).toHaveCount(1);

  await removeGroup(page, 2).press('Enter');
  const last = removeGroup(page, 1);
  await expect(last).toBeDisabled();
  await expect(last).toHaveAccessibleDescription('Keep at least one item in the grouped filter');
  await expect(
    group(page, 1).getByRole('button', { name: 'Edit filter Type is png' }),
  ).toBeFocused();
  await last.press('Enter');
  await expect(last).toBeFocused();
  expect(await filter(page)).toEqual({ kind: 'or', operands: [middle] });
});

test('a delayed group removal leaves focus where the user moved it', async ({ page }) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('button', { name: 'Apply repeated groups' }).click();
  await page.getByRole('radio', { name: 'Apply changes late' }).check();
  const last = removeGroup(page, 3);
  await last.press('Enter');
  await expect(last).toBeFocused();
  expect(await filter(page)).toEqual(repeatedRoot);
  const outside = page.getByRole('checkbox', { name: 'Enable pins' });
  await outside.focus();
  await page.clock.runFor(350);
  await expect(last).toHaveCount(0);
  await expect(outside).toBeFocused();
  expect(await filter(page)).toEqual({ kind: 'or', operands: [repeated, middle] });
});

test('accepting removal of the only subgroup restores focus to the surviving flat comparison', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Apply a mixed grouped filter' }).click();
  await removeGroup(page, 1).press('Enter');
  await expect(removeGroup(page, 1)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Remove filter Type is png' })).toBeFocused();
  await expect(
    page.getByRole('combobox', { name: 'Filter Controlled objects' }),
  ).not.toHaveAttribute('aria-disabled');
  expect(await filter(page)).toEqual({ kind: 'or', operands: [operand('png')] });
});

const creator = (page: Page) => page.getByRole('dialog', { name: 'Create filter group' });
const createTrigger = (page: Page) =>
  page
    .getByRole('button', { name: 'Create filter group', exact: true })
    .and(page.locator('[popovertarget]'));
const flatCandidates = { kind: 'or', operands: [operand('csv'), operand('png'), operand('csv')] };

async function openCreator(page: Page, fixture = 'Apply flat group candidates') {
  await open(page);
  await page.getByRole('button', { name: fixture }).click();
  await createTrigger(page).press('Enter');
  await expect(creator(page)).toBeVisible();
}

test('group creation drafts a contiguous span and submits only an explicit controlled proposal', async ({
  page,
}) => {
  await openCreator(page);
  const dialog = creator(page);
  await expect(dialog.getByLabel('Group join')).toHaveValue('or');
  await expect(dialog.getByLabel('Start comparison').getByRole('option')).toHaveText([
    '1. Type is csv',
    '2. Type is png',
    '3. Type is csv',
  ]);

  const choose = async () => {
    await dialog.getByLabel('Start comparison').selectOption('1');
    await dialog.getByLabel('End comparison').selectOption('2');
    await dialog.getByLabel('Group join').selectOption('and');
    expect(await filter(page)).toEqual(flatCandidates);
  };
  await choose();
  await dialog.getByRole('button', { name: 'Close' }).press('Escape');
  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await createTrigger(page).press('Enter');
  await choose();
  await dialog.getByRole('button', { name: 'Create filter group' }).press('Enter');
  await expect(dialog).toHaveCount(0);
  expect(await filter(page)).toEqual(flatCandidates);
  await expect(createTrigger(page)).toBeFocused();

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await createTrigger(page).press('Enter');
  await choose();
  await dialog.getByRole('button', { name: 'Create filter group' }).press('Enter');
  await expect(group(page, 2)).toBeVisible();
  expect(await filter(page)).toEqual({
    kind: 'or',
    operands: [operand('csv'), { kind: 'and', operands: [operand('png'), operand('csv')] }],
  });
  await expect(createTrigger(page)).toBeFocused();
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: 'Filter group created' }),
  ).toHaveCount(1);
});

test('the end selector stops at an existing subgroup and permits an explicit singleton', async ({
  page,
}) => {
  await openCreator(page, 'Apply separated group candidates');
  const dialog = creator(page);
  await expect(dialog.getByLabel('Start comparison').getByRole('option')).toHaveText([
    '1. Type is csv',
    '3. Type is png',
  ]);
  await expect(dialog.getByLabel('End comparison').getByRole('option')).toHaveText([
    '1. Type is csv',
  ]);
  await dialog.getByLabel('Start comparison').selectOption('2');
  await expect(dialog.getByLabel('End comparison').getByRole('option')).toHaveText([
    '3. Type is png',
  ]);
  await dialog.getByRole('button', { name: 'Create filter group' }).press('Enter');
  await expect(group(page, 3)).toBeVisible();
  expect(await filter(page)).toEqual({
    kind: 'or',
    operands: [
      operand('csv'),
      { kind: 'and', operands: [operand('json')] },
      { kind: 'or', operands: [operand('png')] },
    ],
  });
});

test('an accepted external change retires the open creation draft and restores owned focus', async ({
  page,
}) => {
  await page.clock.install();
  await open(page);
  await page.getByRole('button', { name: 'Apply flat group candidates' }).click();
  await page.getByRole('button', { name: 'Schedule grouped update' }).click();
  await createTrigger(page).press('Enter');
  await expect(creator(page)).toBeVisible();
  await creator(page).getByLabel('End comparison').focus();
  await page.clock.fastForward(1000);
  await expect(creator(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
  expect(await filter(page)).toEqual(grouped('csv', 'json'));
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: 'Filter group created' }),
  ).toHaveCount(0);
});

test('grouping and ungrouping the entire root preserve its join and restore keyboard focus', async ({
  page,
}) => {
  await openCreator(page);
  const dialog = creator(page);
  await dialog.getByLabel('End comparison').selectOption('2');
  await dialog.getByRole('button', { name: 'Create filter group' }).press('Enter');
  await expect(createTrigger(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
  expect(await filter(page)).toEqual({ kind: 'or', operands: [flatCandidates] });
  await ungroup(page, 1).press('Enter');
  await expect(group(page, 1)).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Edit filter Type is csv', exact: true }).first(),
  ).toBeFocused();
  expect(await filter(page)).toEqual(flatCandidates);
});

async function openGroupOrder(page: Page) {
  await open(page);
  await page.getByRole('button', { name: 'Edit group order and joins' }).press('Enter');
  await expect(page.getByRole('combobox', { name: 'Root join' })).toBeVisible();
}

test('grouped comparison movement is explicit and follows only an accepted occurrence', async ({
  page,
}) => {
  await openGroupOrder(page);
  const later = group(page, 2).getByRole('button', { name: 'Move Type is csv later' });
  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await later.press('Enter');
  await expect(later).toBeFocused();
  expect(await filter(page)).toEqual(grouped());

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await later.press('Enter');
  await expect(
    group(page, 2).getByRole('button', { name: 'Move Type is csv earlier' }),
  ).toBeFocused();
  expect(await filter(page)).toEqual({
    kind: 'or',
    operands: [
      { kind: 'and', operands: [operand('csv')] },
      { kind: 'or', operands: [operand('png'), operand('csv')] },
    ],
  });
  await expect(
    page.locator('[aria-live="polite"]').filter({ hasText: 'Moved Type is csv' }),
  ).toHaveCount(1);
});

test('moving a root subgroup keeps focus on that subgroup and preserves its comparisons', async ({
  page,
}) => {
  await openGroupOrder(page);
  await page.getByRole('button', { name: 'Move Filter group 2 (or) earlier' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Move Filter group 1 (or) later' })).toBeFocused();
  expect(await filter(page)).toEqual({
    kind: 'or',
    operands: [
      { kind: 'or', operands: [operand('csv'), operand('png')] },
      { kind: 'and', operands: [operand('csv')] },
    ],
  });
});

test('root and subgroup joins show accepted values after controlled refusal or acceptance', async ({
  page,
}) => {
  await openGroupOrder(page);
  const inner = page.getByRole('combobox', { name: 'Join for filter group 2' });
  const root = page.getByRole('combobox', { name: 'Root join' });
  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await inner.focus();
  await inner.selectOption('and');
  await expect(inner).toHaveValue('or');
  await expect(inner).toBeFocused();
  expect(await filter(page)).toEqual(grouped());

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await inner.focus();
  await inner.selectOption('and');
  await expect(inner).toHaveValue('and');
  await expect(inner).toBeFocused();
  const operands = [
    { kind: 'and', operands: [operand('csv')] },
    { kind: 'and', operands: [operand('csv'), operand('png')] },
  ];
  expect(await filter(page)).toEqual({ kind: 'or', operands });
  await root.focus();
  await root.selectOption('and');
  await expect(root).toBeFocused();
  await expect(root).toHaveValue('and');
  expect(await filter(page)).toEqual({ kind: 'and', operands });
});

test('an externally changed accepted tree refuses a join choice from its stale focus snapshot', async ({
  page,
}) => {
  await page.clock.install();
  await openGroupOrder(page);
  await page.getByRole('button', { name: 'Schedule grouped update' }).click();
  const inner = page.getByRole('combobox', { name: 'Join for filter group 2' });
  await inner.focus();
  await page.clock.fastForward(1000);
  await expect(
    group(page, 2).getByRole('button', { name: 'Edit filter Type is json' }),
  ).toBeVisible();
  await expect(inner).toBeFocused();
  await inner.selectOption('and');
  await expect(inner).toHaveValue('or');
  await expect(inner).toBeFocused();
  expect(await filter(page)).toEqual(grouped('csv', 'json'));
  await inner.selectOption('and');
  await expect(inner).toHaveValue('and');
  expect(await filter(page)).toEqual({
    kind: 'or',
    operands: [
      { kind: 'and', operands: [operand('csv')] },
      { kind: 'and', operands: [operand('csv'), operand('json')] },
    ],
  });
});

test('an external expression that removes the focused join restores focus to Clear filters', async ({
  page,
}) => {
  await page.clock.install();
  await openGroupOrder(page);
  await page.getByRole('button', { name: 'Schedule custom update' }).click();
  await page.getByRole('combobox', { name: 'Join for filter group 2' }).focus();
  await page.clock.fastForward(1000);
  await expect(page.getByRole('button', { name: 'Remove filter Custom filter' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Clear filters' })).toBeFocused();
});

test('nested groups preserve exact occurrences and focus across controlled edits', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('button', { name: 'Apply nested groups' }).click();
  const branch = (firstValue = 'csv') => ({
    kind: 'or',
    operands: [operand(firstValue), operand('png')],
  });
  const expected = (children: (ReturnType<typeof branch> | ReturnType<typeof operand>)[]) => ({
    kind: 'or',
    operands: [{ kind: 'and', operands: children }, operand('csv')],
  });
  const first = page.getByRole('list', { name: 'Filter group 1.1 (or)', exact: true });
  const last = page.getByRole('list', { name: 'Filter group 1.3 (or)', exact: true });
  const original = last.getByRole('button', { name: 'Edit filter Type is csv', exact: true });
  const edit = async () => {
    await original.press('Enter');
    await expect(editor(page).locator(':focus')).toHaveCount(1);
    await editor(page).getByLabel('Value').selectOption('json');
    await editor(page).getByRole('button', { name: 'Apply' }).press('Enter');
    await expect(editor(page)).toHaveCount(0);
  };

  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await edit();
  await expect(original).toBeFocused();
  expect(await filter(page)).toEqual(expected([branch(), operand('log'), branch()]));

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await edit();
  await expect(last.getByRole('button', { name: 'Edit filter Type is json' })).toBeFocused();
  await expect(first.getByRole('button', { name: 'Edit filter Type is csv' })).toBeVisible();
  expect(await filter(page)).toEqual(expected([branch(), operand('log'), branch('json')]));

  await page.getByRole('button', { name: 'Edit group order and joins' }).press('Enter');
  const join = page.getByRole('combobox', { name: 'Join for filter group 1.3', exact: true });
  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await join.focus();
  await join.selectOption('and');
  await expect(join).toHaveValue('or');
  await expect(join).toBeFocused();
  expect(await filter(page)).toEqual(expected([branch(), operand('log'), branch('json')]));

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await join.focus();
  await join.selectOption('and');
  await expect(join).toHaveValue('and');
  await expect(join).toBeFocused();
  expect(await filter(page)).toEqual(
    expected([branch(), operand('log'), { ...branch('json'), kind: 'and' }]),
  );

  await page.getByRole('button', { name: 'Apply nested groups' }).click();
  const removeFirst = page.getByRole('button', { name: 'Remove filter group 1.1', exact: true });
  await page.getByRole('radio', { name: 'Decline changes' }).check();
  await removeFirst.press('Enter');
  await expect(removeFirst).toBeFocused();
  expect(await filter(page)).toEqual(expected([branch(), operand('log'), branch()]));

  await page.getByRole('radio', { name: 'Accept changes' }).check();
  await removeFirst.press('Enter');
  await expect(removeFirst).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Remove filter Type is log' })).toBeFocused();
  expect(await filter(page)).toEqual(expected([operand('log'), branch()]));
});
