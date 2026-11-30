import { expect, test, type Page } from '@playwright/test';

import { objectRecords } from '../src/table/objects';
import { addFilter, filterInput, openFileBrowser, openTable, pressTab, rowNames } from './fixtures';

// The filter both routes build in the composed example, written out independently.
const EXPECTED = {
  kind: 'or',
  operands: [
    { kind: 'compare', property: 'readingState', operator: '=', value: 'FILTERED' },
    { kind: 'compare', property: 'size', operator: '<', value: 20000 },
  ],
};
// The objects it matches, computed from the fixture without the evaluator.
const EXPECTED_NAMES = objectRecords()
  .map((record) => record.value)
  .filter((value) => value.readingState === 'FILTERED' || value.size < 20000)
  .map((value) => value.name);

const expression = async (page: Page) =>
  JSON.parse((await page.locator('#filter-expression').textContent()) ?? 'null') as unknown;
const listed = (page: Page) =>
  page
    .getByRole('list', { name: 'Objects' })
    .getByRole('listitem')
    .evaluateAll((items) => items.map((item) => item.textContent!.split(' · ')[0]!.trim()));
const tokens = (page: Page) => page.getByRole('list', { name: 'Filters' });
const option = (page: Page, name: string | RegExp) => page.getByRole('option', { name });
const valueStatus = (page: Page) => page.locator('.hielo-property-filter__status');

async function expectResult(page: Page) {
  expect(await expression(page), 'the editor built another expression').toEqual(EXPECTED);
  await expect(page.locator('.hielo-text-filter__count')).toHaveText(
    `${EXPECTED_NAMES.length} matches`,
  );
  expect(await listed(page), 'the shown objects are not the expected ones').toEqual(
    EXPECTED_NAMES.slice(0, 10),
  );
}

test.describe('property filter', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/#/table/composed');
    await expect(page.getByRole('list', { name: 'Objects' }).getByRole('listitem')).toHaveCount(10);
  });

  test('typing builds the expected OR filter by keyboard alone', async ({ page }) => {
    const input = filterInput(page, 'Filter objects');
    await input.focus();
    await page.keyboard.type('Reading state = filtered');
    await page.keyboard.press('Enter');
    await page.keyboard.type('Size in bytes < 20000');
    await page.keyboard.press('Enter');
    await expect(tokens(page)).toContainText('Reading state is Filtered');
    const join = page.getByRole('combobox', { name: /^Join before/ });
    await join.focus();
    await page.keyboard.press('o');
    await expect(join, 'the join did not change by keyboard').toHaveValue('or');
    await expectResult(page);
  });

  test('commits identical operands separately without conflating their tokens', async ({
    page,
  }) => {
    const input = filterInput(page, 'Filter objects');
    for (let i = 0; i < 2; i += 1) {
      await input.fill('Type = json');
      await input.press('Enter');
    }
    const operand = { kind: 'compare', property: 'type', operator: '=', value: 'json' };
    expect(await expression(page)).toEqual({ kind: 'and', operands: [operand, operand] });
    await expect(tokens(page).getByRole('button', { name: /remove/i })).toHaveCount(2);
  });

  test('choosing suggestions builds the same filter by pointer', async ({ page }) => {
    const input = filterInput(page, 'Filter objects');
    await input.click();
    await option(page, 'Reading state').click();
    await option(page, /^Reading state = \(is\)$/).click();
    await option(page, 'Filtered').click();
    await input.click();
    await option(page, 'Size in bytes').click();
    await option(page, /^Size in bytes < \(less than\)$/).click();
    await input.pressSequentially('20000');
    await option(page, 'Use “20000”').click();
    await page.getByRole('combobox', { name: /^Join before/ }).selectOption('or');
    await expectResult(page);
  });

  test('the list keeps focus in the input and names a shown option; Escape closes it', async ({
    page,
  }) => {
    const input = filterInput(page, 'Filter objects');
    await input.focus();
    await page.keyboard.press('ArrowDown');
    await expect(input, 'focus left the input').toBeFocused();
    const active = await input.getAttribute('aria-activedescendant');
    expect(active, 'no option is active').not.toBeNull();
    await expect(page.locator(`[id="${active}"]`), 'the active option is not shown').toBeVisible();
    await expect(page.locator(`[id="${active}"]`)).toHaveText('Type');
    await page.keyboard.type('x');
    await expect(input, 'a vanished option stayed active').not.toHaveAttribute(
      'aria-activedescendant',
    );
    await page.keyboard.press('Escape');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await pressTab(page);
    await expect(input).not.toBeFocused();
  });

  test('a phrase that cannot commit keeps its text and says why', async ({ page }) => {
    const input = filterInput(page, 'Filter objects');
    await addFilter(page, 'Size in bytes >= 12kb', 'Filter objects');
    await expect(input).toHaveValue('Size in bytes >= 12kb');
    await expect(input, 'the reason is not given').toHaveAccessibleDescription('Enter a number');
    await addFilter(page, 'invoice', 'Filter objects');
    await expect(input).toHaveAccessibleDescription('Choose a property');
    await expect(tokens(page)).toHaveCount(0);
  });

  test('editing a token replaces only it, and the join stays one for all tokens', async ({
    page,
  }) => {
    await addFilter(page, 'Type = csv', 'Filter objects');
    await addFilter(page, 'Size in bytes < 20000', 'Filter objects');
    await addFilter(page, 'Reading state = Deep-frozen', 'Filter objects');
    const joins = page.getByRole('combobox', { name: /^Join before/ });
    await expect(joins).toHaveCount(2);
    await joins.nth(1).selectOption('or');
    await expect(joins.nth(0), 'the joins differ').toHaveValue('or');
    await page.getByRole('button', { name: 'Edit filter Size in bytes less than 20,000' }).click();
    const form = page.getByRole('dialog', { name: 'Edit filter' });
    await expect(form.getByLabel('Value')).toHaveValue('20000');
    await form.getByLabel('Value').fill('30000');
    await form.getByRole('button', { name: 'Apply' }).click();
    await expect(
      page.getByRole('button', { name: 'Edit filter Size in bytes less than 30,000' }),
      'the edit was not applied',
    ).toBeFocused();
    expect(await expression(page), 'editing changed more than its token').toEqual({
      kind: 'or',
      operands: [
        { kind: 'compare', property: 'type', operator: '=', value: 'csv' },
        { kind: 'compare', property: 'size', operator: '<', value: 30000 },
        { kind: 'compare', property: 'readingState', operator: '=', value: 'DEEP_FROZEN' },
      ],
    });
  });

  test('an unchanged Apply changes nothing, and a filter changed under an open form closes it', async ({
    page,
  }) => {
    await addFilter(page, 'Type = csv', 'Filter objects');
    await addFilter(page, 'Size in bytes < 20000', 'Filter objects');
    const before = await expression(page);
    await page.getByRole('button', { name: 'Edit filter Type is csv' }).click();
    const form = page.getByRole('dialog', { name: 'Edit filter' });
    await form.getByRole('button', { name: 'Apply' }).click();
    expect(await expression(page)).toEqual(before);
    // A later search settles a result; an unchanged Apply must not be announced with it.
    await page.getByRole('searchbox', { name: 'Search objects' }).fill('report');
    await expect(page.locator('.hielo-text-filter__count')).toBeVisible();
    await page.waitForTimeout(300);
    await expect(
      page.locator('.hielo-property-filter [aria-live="polite"]'),
      'an unchanged Apply was announced',
    ).not.toContainText('Filter changed');
    await page.getByRole('searchbox', { name: 'Search objects' }).fill('');
    // The second token's form is open when the application's filter puts another editable
    // comparison in its place.
    const sizeToken = page.getByRole('button', {
      name: 'Edit filter Size in bytes less than 20,000',
    });
    await sizeToken.click();
    await expect(form).toBeVisible();
    // Opening is reported asynchronously; until then the form still follows its token.
    await expect(sizeToken).toHaveAttribute('aria-expanded', 'true');
    // The application replaces the filter while the form is open (without a pointer event,
    // which would dismiss the form itself).
    await page
      .getByRole('button', { name: 'Filter png names containing report' })
      .evaluate((button) => (button as HTMLElement).click());
    await expect(form, 'the form stayed open on a token that is gone').toBeHidden();
    expect(await expression(page)).toEqual({
      kind: 'and',
      operands: [
        { kind: 'compare', property: 'name', operator: 'contains', value: 'report' },
        { kind: 'compare', property: 'type', operator: '=', value: 'png' },
      ],
    });
  });

  test('an OR held through a single token applies to the next one', async ({ page }) => {
    await addFilter(page, 'Type = csv', 'Filter objects');
    await addFilter(page, 'Type = png', 'Filter objects');
    await page.getByRole('combobox', { name: /^Join before/ }).selectOption('or');
    await page.getByRole('button', { name: 'Remove filter Type is png' }).click();
    await addFilter(page, 'Type = json', 'Filter objects');
    expect(await expression(page), 'the join fell back to and').toMatchObject({ kind: 'or' });
    await page.getByRole('button', { name: 'Clear filters' }).click();
    await addFilter(page, 'Type = csv', 'Filter objects');
    await addFilter(page, 'Type = png', 'Filter objects');
    expect(await expression(page), 'Clear filters kept the old join').toMatchObject({
      kind: 'and',
    });
  });

  test('a filter on a property the editor does not offer is read-only and kept', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Filter png names containing report' }).click();
    const token = page.getByRole('button', { name: 'Edit filter name contains report' });
    await expect(token, 'the foreign token can be edited').toHaveAttribute('aria-disabled', 'true');
    await expect(token).toHaveAccessibleDescription("This filter can't be edited here");
    await addFilter(page, 'Type = csv', 'Filter objects');
    await page.getByRole('button', { name: 'Edit filter Type is csv' }).click();
    const form = page.getByRole('dialog', { name: 'Edit filter' });
    await form.getByLabel('Value').selectOption('json');
    await form.getByRole('button', { name: 'Apply' }).click();
    await expect(
      page.getByRole('button', { name: 'Edit filter Type is json' }),
      'the edit was not applied',
    ).toBeVisible();
    expect(await expression(page), 'the foreign comparison was changed').toEqual({
      kind: 'and',
      operands: [
        { kind: 'compare', property: 'name', operator: 'contains', value: 'report' },
        { kind: 'compare', property: 'type', operator: '=', value: 'png' },
        { kind: 'compare', property: 'type', operator: '=', value: 'json' },
      ],
    });
  });
});

test.describe('suggested values', () => {
  test('only the latest request answers, a late failure is dropped, and closing abandons a request', async ({
    page,
  }) => {
    await openTable(page, 'remote');
    const log = page.locator('#suggestion-log');
    // The demo's controls are used without moving focus: leaving the input closes its list
    // and abandons its requests.
    const press = (name: string) =>
      page.getByRole('button', { name }).evaluate((button) => (button as HTMLElement).click());
    await page.getByRole('checkbox', { name: 'Hold suggestions' }).check();
    // The first request (for "e") will fail; the next answers.
    await page.getByRole('checkbox', { name: 'Fail the next suggestion request' }).check();
    const input = filterInput(page);
    await input.fill('Name = e');
    await expect(log).toHaveText('e');
    await input.press('x');
    await expect(log, 'the earlier request was not aborted').toHaveText('e (aborted), ex');
    await press('Release oldest suggestion');
    await expect(
      valueStatus(page),
      "a stale failure replaced the newer request's loading",
    ).toHaveText('Loading values');
    await press('Release oldest suggestion');
    await expect(option(page, /^export-/).first()).toBeVisible();
    await expect(option(page, /^events-/), 'a stale answer was shown').toHaveCount(0);
    await input.press('p');
    await expect(log).toHaveText('e (aborted), ex, exp');
    await input.press('Escape');
    await expect(log, 'closing the list did not abandon its request').toHaveText(
      'e (aborted), ex, exp (aborted)',
    );
  });

  test('a stale answer does not replace the newer request', async ({ page }) => {
    await openTable(page, 'remote');
    const press = (name: string) =>
      page.getByRole('button', { name }).evaluate((button) => (button as HTMLElement).click());
    await page.getByRole('checkbox', { name: 'Hold suggestions' }).check();
    const input = filterInput(page);
    await input.fill('Name = e');
    await expect(page.locator('#suggestion-log')).toHaveText('e');
    await input.press('x');
    await expect(page.locator('#suggestion-log')).toHaveText('e (aborted), ex');
    await press('Release oldest suggestion');
    await expect(
      valueStatus(page),
      "a stale answer replaced the newer request's loading",
    ).toHaveText('Loading values');
    await expect(option(page, /^events-/), 'a stale answer was shown').toHaveCount(0);
  });

  test('Retry by keyboard recovers without leaving the box', async ({ page }) => {
    await openTable(page, 'remote');
    await page.getByRole('checkbox', { name: 'Fail the next suggestion request' }).check();
    const input = filterInput(page);
    await input.fill('Name = exp');
    await expect(valueStatus(page)).toHaveText("Couldn't load values");
    await page.keyboard.press('ArrowUp');
    const active = await input.getAttribute('aria-activedescendant');
    await expect(page.locator(`[id="${active}"]`)).toHaveText('Retry loading values');
    await page.keyboard.press('Enter');
    await expect(option(page, /^export-/).first(), 'Retry did not recover').toBeVisible();
    await expect(
      page.locator('#suggestion-log'),
      'a settled request was aborted, or Retry asked for other text',
    ).toHaveText('exp, exp');
  });

  test('the active suggestion stays inside the scrolled list', async ({ page }) => {
    await openTable(page, 'remote');
    const input = filterInput(page);
    await input.fill('Name = e');
    await expect(option(page, /^export-/).first()).toBeVisible();
    expect(
      await page.getByRole('listbox').evaluate((list) => list.scrollHeight > list.clientHeight),
      'the list does not overflow',
    ).toBe(true);
    await page.keyboard.press('ArrowUp');
    const active = await input.getAttribute('aria-activedescendant');
    const inside = await page.evaluate((id) => {
      const row = document.getElementById(id!)!.getBoundingClientRect();
      const list = document.querySelector('[role="listbox"]')!.getBoundingClientRect();
      return row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
    }, active);
    expect(inside, 'the active suggestion is scrolled out of view').toBe(true);
  });

  test('a continuation keeps the accepted active value and commits it exactly', async ({
    page,
  }) => {
    await openTable(page, 'remote');
    await page.getByRole('checkbox', { name: 'Page suggestions' }).check();
    const input = filterInput(page);
    const more = option(page, 'Load more values');
    await input.fill('Name = exp');
    await expect(option(page, /^export-/)).toHaveCount(2);
    const first = option(page, /^export-/).first();
    const id = await first.getAttribute('id');
    const index = await page
      .getByRole('listbox')
      .getByRole('option')
      .evaluateAll((options, target) => options.findIndex((option) => option.id === target), id);
    expect(index).toBeGreaterThanOrEqual(0);
    for (let i = 0; i <= index; i += 1) await input.press('ArrowDown');
    await expect(input).toHaveAttribute('aria-activedescendant', id!);
    const highlighted = page.locator(`[id="${id}"]`);
    await expect(highlighted).toHaveText(/^export-/);
    const value = (await highlighted.textContent())!.trim();
    await more.click();
    await expect(option(page, /^export-/)).toHaveCount(4);
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute('aria-activedescendant', id!);
    await expect(highlighted).toHaveText(value);
    await input.press('Enter');
    await expect(tokens(page)).toContainText(value);
  });

  for (const refusal of [
    'Malform the next suggestion operand',
    'Repeat the next suggestion cursor',
  ]) {
    test(`keeps accepted values and retries a failed page: ${refusal}`, async ({ page }) => {
      await openTable(page, 'remote');
      await page.getByRole('checkbox', { name: 'Page suggestions' }).check();
      await page.getByRole('checkbox', { name: refusal }).check();
      const input = filterInput(page);
      await input.fill('Name = exp');
      await expect(option(page, /^export-/)).toHaveCount(2);
      await input.press('ArrowUp');
      await expect(
        page.locator(`[id="${await input.getAttribute('aria-activedescendant')}"]`),
      ).toHaveText('Load more values');
      await input.press('Enter');
      await expect(valueStatus(page)).toHaveText("Couldn't load more values");
      await expect(option(page, 'Malformed option')).toHaveCount(0);
      await expect(option(page, /^export-/)).toHaveCount(2);
      await input.press('ArrowUp');
      await expect(
        page.locator(`[id="${await input.getAttribute('aria-activedescendant')}"]`),
      ).toHaveText('Retry loading values');
      await input.press('Enter');
      await expect(option(page, /^export-/)).toHaveCount(4);
      await expect(page.locator('#suggestion-log')).toHaveText('exp, exp @2, exp @2');
      await expect(input).toBeFocused();
    });
  }

  test('changing only the operator or reopening the same phrase retires its old reply', async ({
    page,
  }) => {
    await openTable(page, 'remote');
    const log = page.locator('#suggestion-log');
    const press = () =>
      page
        .getByRole('button', { name: 'Release oldest suggestion' })
        .evaluate((button) => (button as HTMLElement).click());
    await page.getByRole('checkbox', { name: 'Hold suggestions' }).check();
    const input = filterInput(page);
    await input.fill('Name = exp');
    await expect(log).toHaveText('exp');
    await input.fill('Name != exp');
    await expect(log).toHaveText('exp (aborted), != exp');
    await input.press('Escape');
    await expect(log).toHaveText('exp (aborted), != exp (aborted)');
    await input.press('ArrowDown');
    await expect(log).toHaveText('exp (aborted), != exp (aborted), != exp');
    await press();
    await press();
    await expect(valueStatus(page)).toHaveText('Loading values');
    await expect(option(page, /^export-/)).toHaveCount(0);
    await press();
    await expect(option(page, /^export-/).first()).toBeVisible();
  });

  test('windowed PropertyFilter keeps the active value and draft through paging and Retry', async ({
    page,
  }) => {
    await page.goto('/?wide-suggestions#/table/remote');
    await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
    await page.getByRole('checkbox', { name: 'Hold suggestions' }).check();
    await page.getByRole('checkbox', { name: 'Malform the next suggestion operand' }).check();
    const release = () =>
      page
        .getByRole('button', { name: 'Release oldest suggestion' })
        .evaluate((button) => (button as HTMLElement).click());
    const input = filterInput(page);
    const log = page.locator('#suggestion-log');
    const list = page.getByRole('listbox');
    const status = valueStatus(page);

    await input.fill('Name = ex');
    await expect(log).toHaveText('ex');
    await input.fill('Name != e');
    await expect(log).toHaveText('ex (aborted), != e');
    await release();
    await expect(status).toHaveText('Loading values');
    await expect(option(page, /^export-/)).toHaveCount(0);
    await release();
    await expect(option(page, 'export-002.json')).toHaveAttribute('aria-setsize', '38');
    await expect(option(page, 'events-105.png')).toHaveCount(0);

    // Wrap to Load more, then move back past Use to the last accepted value.
    for (let i = 0; i < 3; i += 1) await input.press('ArrowUp');
    const chosen = option(page, 'events-105.png');
    const insideList = () =>
      chosen.evaluate((element) => {
        const scrollport = element.closest('[role="listbox"]');
        if (!(scrollport instanceof HTMLElement)) throw new Error('Suggestion has no listbox.');
        const top = scrollport.getBoundingClientRect().top + scrollport.clientTop;
        const bottom = top + scrollport.clientHeight;
        const row = element.getBoundingClientRect();
        return scrollport.scrollTop > 0 && row.top >= top - 1 && row.bottom <= bottom + 1;
      });
    await expect(chosen).toHaveAttribute('aria-selected', 'true');
    await expect.poll(insideList, { message: 'Keyboard reveal inside the listbox' }).toBe(true);
    await expect(chosen).toBeInViewport({ ratio: 0.9 });
    await expect(option(page, 'export-002.json')).toHaveCount(0);
    const chosenId = await chosen.getAttribute('id');
    if (chosenId === null) throw new Error('The active value has no id.');

    await option(page, 'Load more values').click();
    await expect(log).toHaveText('ex (aborted), != e, != e @36');
    await expect(status).toHaveText('Loading more values');
    await expect(list).toHaveAttribute('aria-busy', 'true');
    await expect(input).toHaveAttribute('aria-activedescendant', chosenId);
    await expect(input).toHaveValue('Name != e');
    await release();
    await expect(status).toHaveText("Couldn't load more values");
    await expect(input).toHaveAttribute('aria-activedescendant', chosenId);
    await expect(option(page, 'Malformed option')).toHaveCount(0);

    await option(page, 'Retry loading values').click();
    await expect(log).toHaveText('ex (aborted), != e, != e @36, != e @36');
    await expect(status).toHaveText('Loading more values');
    await expect(input).toHaveAttribute('aria-activedescendant', chosenId);
    await release();
    await expect(chosen).toHaveAttribute('aria-setsize', '41');
    await expect
      .poll(insideList, { message: 'Active option stays in view after Retry' })
      .toBe(true);
    await expect(chosen).toBeInViewport({ ratio: 0.9 });
    await expect(input).toHaveAttribute('aria-activedescendant', chosenId);
    await expect(input).toHaveValue('Name != e');
    await expect(input).toBeFocused();
    await input.press('Enter');
    await expect(
      tokens(page).getByRole('button', { name: 'Edit filter Name is not events-105.png' }),
    ).toBeVisible();
  });

  test('the same filter gives the same objects locally and remotely', async ({ page }) => {
    const shown: string[][] = [];
    for (const variant of ['local', 'remote'] as const) {
      await openTable(page, variant);
      await addFilter(page, 'Reading state = Deep-frozen');
      await addFilter(page, 'Size in bytes < 400000');
      await expect(tokens(page)).toContainText('Size in bytes less than 400,000');
      await expect(page.locator('tbody tr[data-stale]')).toHaveCount(0);
      shown.push(await rowNames(page));
    }
    const expected = objectRecords()
      .map((record) => record.value)
      .filter((value) => value.readingState === 'DEEP_FROZEN' && value.size < 400000)
      .map((value) => value.name)
      .slice(0, 20);
    expect(shown[0], 'the local table shows other objects').toEqual(expected);
    expect(shown[1], 'the remote table disagrees with the local one').toEqual(expected);
  });
});

test.describe('file browser', () => {
  for (const view of ['tree', 'table'] as const) {
    test(`a type filter keeps the matching files' folders in the ${view}`, async ({ page }) => {
      await openFileBrowser(page, { view });
      await addFilter(page, 'Type = svg');
      const names =
        view === 'tree'
          ? () =>
              page
                .getByRole('treeitem')
                .evaluateAll((items) => items.map((item) => item.getAttribute('data-label')))
          : () => rowNames(page);
      await expect
        .poll(async () => (await names()).sort(), {
          message: 'the svg files and their folders are not shown',
        })
        .toEqual(['assets', 'file.svg', 'folder.svg', 'icons', 'logo.svg']);
      await expect(page.getByText('3 matches', { exact: true }).first()).toBeVisible();
      if (view === 'tree') {
        // The tree has no announcer of its own for filters: the filter announces the result.
        await expect(
          page.locator('.hielo-property-filter [aria-live="polite"]'),
          'the tree page did not announce the result',
        ).toHaveText('Filter added: Type is svg. 3 matches');
      }
    });
  }
});
