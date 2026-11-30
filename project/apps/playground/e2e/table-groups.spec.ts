import { expect, test, type Page } from '@playwright/test';

test('remote group preview respects an exclusion across pages without loading every target', async ({
  page,
}) => {
  await page.goto('/#/table/remote-group');
  const table = page.getByRole('table', { name: 'Remote group objects' });
  const row = (id: string) =>
    table.getByRole('row').filter({
      has: page.getByText(id, { exact: true }),
    });
  const pages = page.getByRole('navigation', { name: 'Remote group objects pages' });
  const goToPage = (index: number) =>
    pages.getByRole('button', { name: `Page ${index}`, exact: true }).click();
  const select = page.getByRole('button', { name: 'Select all in Report group' });
  const preview = page.getByRole('button', { name: 'Preview group targets' });
  const result = page.getByRole('region', { name: 'Group target preview' });
  const exclusion = (id: string) =>
    page.getByRole('button', { name: `Exclude ${id} from Report group` });

  await expect(row('A')).toBeVisible();
  await expect(row('B')).toHaveCount(0);
  await expect(row('C')).toHaveCount(0);
  await select.focus();
  await page.keyboard.press('Enter');

  await page.getByRole('checkbox', { name: 'Return a partial preview' }).check();
  await preview.click();
  await expect(result).toContainText(/\bA\b/);
  await expect(result).not.toContainText(/\b1 targets?\b/i);
  await goToPage(2);
  await expect(row('B')).toBeVisible();
  await expect(exclusion('B')).toHaveCount(0);

  await page.getByRole('checkbox', { name: 'Return a partial preview' }).uncheck();
  await preview.click();
  await expect(result).toContainText('3 targets');
  await expect(exclusion('B')).toBeVisible();
  const decline = page.getByRole('checkbox', { name: 'Decline group exclusions' });
  await decline.check();
  // Activate from the keyboard: a click does not focus a button in WebKit on macOS (see
  // clickFocusesButtons), and these steps assert where focus goes.
  await exclusion('B').focus();
  await page.keyboard.press('Enter');
  await expect(exclusion('B')).toBeFocused();
  await expect(result).toContainText('3 targets');

  await decline.uncheck();
  await exclusion('B').focus();
  await page.keyboard.press('Enter');
  await expect(preview).toBeFocused();
  await goToPage(1);
  await expect(row('A')).toBeVisible();
  await expect(row('B')).toHaveCount(0);
  await expect(row('C')).toHaveCount(0);
  await preview.click();
  await expect(result).toContainText('2 targets');
  await expect(result.getByRole('listitem')).toHaveText(['A', 'C']);
  await expect(page.getByTestId('group-fixture-c-load-state')).toHaveText('C never loaded');
  await expect(result).not.toContainText(/\bD\b/);

  await page.getByRole('button', { name: 'Clear group selection' }).click();
  await expect(select).toBeVisible();
  await expect(page.getByText('2 targets', { exact: true })).toHaveCount(0);
});

test('an exhaustive group preview stays separate from flat bulk actions', async ({ page }) => {
  await page.goto('/#/table/remote-group');
  const action = page.getByRole('button', { name: 'Actions', exact: true });
  const recordedAction = page.getByTestId('group-fixture-action');
  const selectA = page.getByRole('checkbox', { name: 'Select A', exact: true });

  await expect(selectA).toBeVisible();
  await page.getByRole('button', { name: 'Select all in Report group' }).click();
  await page.getByRole('button', { name: 'Preview group targets' }).click();
  const preview = page.getByRole('region', { name: 'Group target preview' });
  await expect(preview.getByRole('listitem')).toHaveText(['A', 'B', 'C']);
  await expect(preview).toContainText('3 targets');
  await expect(page.getByTestId('group-fixture-c-load-state')).toHaveText('C never loaded');
  await expect(selectA).not.toBeChecked();
  await expect(action).toBeDisabled();
  await expect(action).toHaveAccessibleDescription('Select resources first');
  await expect(recordedAction).toHaveText('No action recorded');

  await selectA.check();
  await action.click();
  await page.getByRole('menuitem', { name: 'Record selection' }).click();
  await expect(recordedAction).toHaveText(JSON.stringify({ scope: 'selection', ids: ['A'] }));
  await expect(preview.getByRole('listitem')).toHaveText(['A', 'B', 'C']);
});

test('local group headers retain focus and Shift follows grouped display order', async ({
  page,
}) => {
  await page.goto('/#/table/local-group');
  const table = page.getByRole('table', { name: 'Local group objects' });
  const checkbox = (id: string) =>
    table.getByRole('checkbox', { name: `Select ${id}`, exact: true });
  const firstGroup = table.getByRole('checkbox', { name: 'Select group B1 on this page' });
  const secondGroup = table.getByRole('checkbox', { name: 'Select group West on this page' });

  // The group key B1 deliberately matches the resource ID of the other group's row.
  await expect(checkbox('B1')).toBeVisible();
  await firstGroup.focus();
  await page.keyboard.press('Space');
  await expect(firstGroup).toBeFocused();
  await expect(firstGroup).toBeChecked();
  await expect(checkbox('A1')).toBeChecked();
  await expect(checkbox('A2')).toBeChecked();
  await expect(checkbox('A0')).toBeDisabled();
  await expect(checkbox('A0')).not.toBeChecked();
  await expect(checkbox('B1')).not.toBeChecked();
  await expect(secondGroup).not.toBeChecked();

  await page.keyboard.press('Space');
  await expect(firstGroup).not.toBeChecked();
  await checkbox('A1').click();
  await expect(firstGroup).toHaveJSProperty('indeterminate', true);
  await checkbox('B1').focus();
  await page.keyboard.press('Shift+Space');
  await expect(checkbox('B1')).toBeFocused();
  await expect(checkbox('A1')).toBeChecked();
  await expect(checkbox('A2')).toBeChecked();
  await expect(checkbox('A0')).not.toBeChecked();
  await expect(checkbox('B1')).toBeChecked();

  const pages = page.getByRole('navigation', { name: 'Local group objects pages' });
  await pages.getByRole('button', { name: 'Page 2', exact: true }).click();
  await expect(checkbox('A3')).not.toBeChecked();
  await expect(firstGroup).not.toBeChecked();
  await expect(secondGroup).toHaveCount(0);
});

test('a virtual grouped table reveals an unmounted group and pins its focused control', async ({
  page,
}) => {
  await page.goto('/#/table/virtual-group');
  const grid = page.getByRole('grid', { name: 'Local group objects' });
  const group = grid.getByRole('checkbox', { name: 'Select group West on this page' });
  await expect(grid).toHaveAttribute('aria-rowcount', '48');
  await expect(group).toHaveCount(0);
  await grid.getByRole('columnheader', { name: 'Name' }).focus();
  await page.keyboard.press('Control+End');
  await expect(grid.getByRole('rowheader', { name: 'B1', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(grid.getByRole('rowheader', { name: /West/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(group).toBeFocused();
  await page.keyboard.press('Space');
  await expect(group).toBeChecked();
  await expect(group).toBeFocused();
  expect(await grid.evaluate((element) => element.parentElement!.scrollTop)).toBeGreaterThan(0);
  await grid.evaluate((element) => {
    const scroller = element.parentElement!;
    scroller.scrollTop = 0;
  });
  await expect(group).toBeFocused();
});

test('a late remote group preview stays retired after an accepted filter change', async ({
  page,
}) => {
  await page.goto('/#/table/remote-group');
  const table = page.getByRole('table', { name: 'Remote group objects' });
  const result = page.getByRole('region', { name: 'Group target preview' });
  await page.getByRole('button', { name: 'Select all in Report group' }).click();
  await page.getByRole('checkbox', { name: 'Hold the next preview' }).check();
  await page.getByRole('button', { name: 'Preview group targets' }).click();
  await expect(result).toHaveText('Loading group preview');

  const search = page.getByRole('searchbox', { name: 'Search Remote group objects' });
  await search.fill('D');
  await search.press('Enter');
  await expect(table.getByRole('rowheader', { name: 'D', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Select all in Report group' })).toBeVisible();
  await page.getByRole('button', { name: 'Release held preview' }).click();
  await expect(result).toHaveText('Group selection cleared because the filter changed.');
  await expect(result.getByRole('listitem')).toHaveCount(0);
  await expect(table.getByRole('button', { name: /Exclude/ })).toHaveCount(0);
});

test('a group action requires an exact preview and one explicit confirmation', async ({ page }) => {
  await page.goto('/#/table/remote-group');
  await page.getByRole('button', { name: 'Select all in Report group' }).click();
  const previewButton = page.getByRole('button', { name: 'Preview group targets' });
  const preview = page.getByRole('region', { name: 'Group target preview' });
  const review = page.getByRole('button', { name: 'Record group targets', exact: true });
  const counter = page.getByTestId('group-fixture-group-action');
  const partial = page.getByRole('checkbox', { name: 'Return a partial preview' });
  await partial.check();
  await previewButton.click();
  await expect(preview.getByRole('listitem')).toHaveText(['A']);
  await expect(review).toBeDisabled();
  await expect(counter).toHaveText('No group action recorded');

  await partial.uncheck();
  await previewButton.click();
  await expect(preview.getByRole('listitem')).toHaveText(['A', 'B', 'C']);
  await review.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Confirm Record group targets' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(/3 targets/);
  await expect(dialog.getByRole('listitem')).toHaveText(['A', 'B', 'C']);
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(review).toBeFocused();
  await expect(counter).toHaveText('No group action recorded');

  await review.click();
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(counter).toHaveText('Recorded 1 group action: A, B, C');
  await expect(page.getByText('Group action applied.', { exact: true })).toBeVisible();
  await expect(review).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Actions', exact: true })).toBeDisabled();
  await expect(page.getByTestId('group-fixture-c-load-state')).toHaveText('C never loaded');
});

test('the atomic provider refuses changed members with the same count', async ({ page }) => {
  await page.goto('/#/table/remote-group');
  await page.getByRole('button', { name: 'Select all in Report group' }).click();
  await page.getByRole('button', { name: 'Preview group targets' }).click();
  await page.getByRole('checkbox', { name: 'Change group action members' }).check();
  await page.getByRole('button', { name: 'Record group targets', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Confirm Record group targets' })
    .getByRole('button', { name: 'Confirm', exact: true })
    .click();
  await expect(page.getByText(/group action.*changed|group targets.*changed/i)).toBeVisible();
  await expect(page.getByTestId('group-fixture-group-action')).toHaveText(
    'No group action recorded',
  );
});

test('a late receipt stays unknown after the accepted filter changes', async ({ page }) => {
  await page.goto('/#/table/remote-group');
  await page.getByRole('button', { name: 'Select all in Report group' }).click();
  const previewButton = page.getByRole('button', { name: 'Preview group targets' });
  const review = page.getByRole('button', { name: 'Record group targets', exact: true });
  const counter = page.getByTestId('group-fixture-group-action');
  await page.getByRole('checkbox', { name: 'Hold group action receipt' }).check();
  await previewButton.click();
  await review.click();
  await page
    .getByRole('dialog', { name: 'Confirm Record group targets' })
    .getByRole('button', { name: 'Confirm', exact: true })
    .click();
  await expect(counter).toHaveText('Recorded 1 group action: A, B, C');

  const search = page.getByRole('searchbox', { name: 'Search Remote group objects' });
  await search.fill('D');
  await search.press('Enter');
  const unknown = page.getByText(
    'The group action outcome is unknown. Verify the result before trying again.',
    { exact: true },
  );
  await expect(unknown).toBeVisible();
  await page.getByRole('button', { name: 'Release group action receipt' }).click();
  await expect(unknown).toBeVisible();

  await search.fill('F');
  await search.press('Enter');
  const table = page.getByRole('table', { name: 'Remote group objects' });
  await expect(table.getByRole('rowheader', { name: 'A', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Select all in Report group' }).click();
  await previewButton.click();
  await expect(
    page.getByRole('region', { name: 'Group target preview' }).getByRole('listitem'),
  ).toHaveText(['A', 'B', 'C']);
  await expect(review).toBeDisabled();
  await expect(counter).toHaveText('Recorded 1 group action: A, B, C');
});

function groupReceiptControls(page: Page) {
  const select = page.getByRole('button', { name: 'Select all in Report group' });
  const preview = page.getByRole('button', { name: 'Preview group targets' });
  const review = page.getByRole('button', { name: 'Record group targets', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Confirm Record group targets' });
  const confirm = dialog.getByRole('button', { name: 'Confirm', exact: true });
  const attempts = page.getByTestId('group-fixture-group-attempts');
  const effects = page.getByTestId('group-fixture-group-action');
  const loss = page.getByRole('checkbox', { name: 'Lose group action reply' });
  const members = page.getByRole('checkbox', { name: 'Change group action members' });
  const replace = page.getByRole('button', { name: 'Replace table controller' });
  const lookupMode = page.getByRole('combobox', { name: 'Receipt lookup mode' });
  const lookup = page.getByRole('button', { name: 'Look up group action receipt' });
  const unknown = page.getByText(
    'The group action outcome is unknown. Verify the result before trying again.',
    { exact: true },
  );

  async function previewGroup() {
    await select.click();
    await preview.click();
    await expect(
      page.getByRole('region', { name: 'Group target preview' }).getByRole('listitem'),
    ).toHaveText(['A', 'B', 'C']);
  }

  async function reviewTargets() {
    await review.click();
    await expect(dialog.getByRole('listitem')).toHaveText(['A', 'B', 'C']);
  }

  async function loseReplyAndReplace(expectedEffects: string) {
    await loss.check();
    await previewGroup();
    await reviewTargets();
    await expect(attempts).toHaveText('Group action attempts: 0');
    await confirm.click();
    await expect(unknown).toBeVisible();
    await expect(attempts).toHaveText('Group action attempts: 1');
    await expect(effects).toHaveText(expectedEffects);
    await expect(review).toBeDisabled();
    await replace.click();
    await expect(unknown).toHaveCount(0);
    await previewGroup();
    await expect(review).toHaveCount(0);
  }

  return {
    attempts,
    confirm,
    dialog,
    effects,
    lookup,
    lookupMode,
    loss,
    members,
    loseReplyAndReplace,
    previewGroup,
    review,
    reviewTargets,
    select,
  };
}

test('recovers an exact authorized whole-group receipt after controller replacement without repeating effects', async ({
  page,
}) => {
  await page.goto('/#/table/remote-group');
  const group = groupReceiptControls(page);
  await group.loseReplyAndReplace('Recorded 1 group action: A, B, C');

  for (const mode of ['missing', 'wrong-targets', 'unauthorized', 'unavailable']) {
    await group.lookupMode.selectOption(mode);
    const message =
      mode === 'unavailable'
        ? 'Receipt lookup is unavailable. Group action remains blocked.'
        : 'No exact authorized receipt. Group action remains blocked.';
    const blocked = page.getByText(message, { exact: true });
    await expect(blocked).toHaveCount(0);
    await group.lookup.click();
    await expect(blocked, `lookup mode ${mode} leaves the original action blocked`).toBeVisible();
    await expect(group.review).toHaveCount(0);
    await expect(group.dialog).toHaveCount(0);
    await expect(group.attempts).toHaveText('Group action attempts: 1');
    await expect(group.effects).toHaveText('Recorded 1 group action: A, B, C');
  }

  await group.lookupMode.selectOption('exact');
  const applied = page.getByText('Exact receipt recovered. The group action already applied.', {
    exact: true,
  });
  await group.lookup.click();
  await expect(applied).toBeVisible();
  await group.lookup.click();
  await expect(applied).toBeVisible();
  await expect(group.review).toHaveCount(0);
  await expect(group.attempts).toHaveText('Group action attempts: 1');
  await expect(group.effects).toHaveText('Recorded 1 group action: A, B, C');
  await expect(page.getByTestId('group-fixture-c-load-state')).toHaveText('C never loaded');
});

test('an exact whole-group no-effect receipt requires fresh confirmation before a new dispatch', async ({
  page,
}) => {
  await page.goto('/#/table/remote-group');
  const group = groupReceiptControls(page);
  await group.members.check();
  await group.loseReplyAndReplace('No group action recorded');

  await group.lookupMode.selectOption('missing');
  await group.lookup.click();
  await expect(
    page.getByText('No exact authorized receipt. Group action remains blocked.', { exact: true }),
  ).toBeVisible();
  await expect(group.review).toHaveCount(0);
  await expect(group.attempts).toHaveText('Group action attempts: 1');

  await group.lookupMode.selectOption('exact');
  await group.lookup.click();
  await expect(
    page.getByText('Exact receipt recovered. No effect. Preview and confirm again.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    group.select,
    'recovering a no-effect receipt retires the old preview',
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Group target preview' }).getByRole('listitem'),
  ).toHaveCount(0);
  await expect(group.dialog).toHaveCount(0);
  await expect(group.attempts).toHaveText('Group action attempts: 1');
  await expect(group.effects).toHaveText('No group action recorded');

  await group.members.uncheck();
  await group.loss.uncheck();
  await group.previewGroup();
  await group.reviewTargets();
  await expect(group.attempts).toHaveText('Group action attempts: 1');
  await expect(group.effects).toHaveText('No group action recorded');
  await group.confirm.click();
  await expect(page.getByText('Group action applied.', { exact: true })).toBeVisible();
  await expect(group.attempts).toHaveText('Group action attempts: 2');
  await expect(group.effects).toHaveText('Recorded 1 group action: A, B, C');
});

test('an unconfigured table sharing collection state leaves the owning dialog and results alone', async ({
  page,
}) => {
  await page.goto('/#/table/remote-group');
  await page.getByRole('checkbox', { name: 'Show unconfigured table' }).check();
  const unconfigured = page.getByRole('region', { name: 'Unconfigured group table' });
  await expect(
    unconfigured.getByRole('table', { name: 'Unconfigured group objects' }),
  ).toBeVisible();
  await page.getByRole('checkbox', { name: 'Hold group action receipt' }).check();
  await page.getByRole('button', { name: 'Select all in Report group' }).click();
  await page.getByRole('button', { name: 'Preview group targets' }).click();
  await page.getByRole('button', { name: 'Record group targets', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Confirm Record group targets' });
  await expect(dialog).toBeVisible();
  await expect(unconfigured.getByRole('dialog')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
  const pending = 'Group action in progress.';
  await expect(page.getByText(pending, { exact: true })).toBeVisible();
  await expect(unconfigured.getByText(pending, { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Release group action receipt' }).click();
  const applied = 'Group action applied.';
  await expect(page.getByText(applied, { exact: true })).toBeVisible();
  await expect(unconfigured.getByText(applied, { exact: true })).toHaveCount(0);
  await expect(page.getByTestId('group-fixture-group-action')).toHaveText(
    'Recorded 1 group action: A, B, C',
  );
});
