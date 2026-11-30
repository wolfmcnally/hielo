import { expect, test, type Locator, type Page } from '@playwright/test';
import { axeViolations, pressTab } from './fixtures';

// The choice controls in a browser: Select, Multiselect, Autosuggest, TokenGroup and a picker
// composed from OptionList, operated by keyboard, with exact option identity, list states,
// focus after token removal and the native values the form submits.

const section = (page: Page) => page.locator('#example-choice');

async function open(page: Page): Promise<Locator> {
  await page.goto('/#/primitives/choice');
  return section(page);
}

/** The text of the option a combobox or listbox names as active, or 'none'. */
function active(owner: Locator): Promise<string> {
  return owner.evaluate((element) => {
    const id = element.getAttribute('aria-activedescendant');
    const option = id ? document.getElementById(id) : null;
    if (!option) return 'none';
    const label = option.cloneNode(true) as HTMLElement;
    label.querySelectorAll('[aria-hidden="true"]').forEach((decoration) => decoration.remove());
    return (label.textContent ?? '').trim().replace(/\s+/g, ' ');
  });
}

async function submitted(scope: Locator): Promise<string> {
  await scope.getByRole('button', { name: 'Launch' }).click();
  return (await scope.getByTestId('choice-submitted').textContent()) ?? '';
}

function choiceFocus(control: Locator) {
  return control.evaluate((element) => {
    const focused = element.ownerDocument.activeElement;
    return {
      focus: focused === element ? 'combobox' : focused?.tagName,
      expanded: element.getAttribute('aria-expanded'),
    };
  });
}

test('Autosuggest customizes accent and case matches with a plain option fallback', async ({
  page,
}) => {
  const scope = await open(page);
  const input = scope.getByRole('combobox', { name: 'Station match' });
  const list = scope.getByRole('listbox', { name: 'Station match' });
  const cafe = list.locator('[data-value="cafe"]');
  const north = list.locator('[data-value="north"]');
  const entered = list.locator('[role="option"]').filter({ hasText: 'Use " CAFE "' });
  await input.fill(' CAFE ');
  await expect(cafe.locator('mark')).toHaveText(['Café', 'CAFE\u0301']);
  await expect(cafe).toHaveAccessibleName('☕ Café / CAFE\u0301');
  // Read from the element: in Playwright 1.65.1's Firefox toHaveJSProperty within a listbox found
  // by its name crashes the page.
  expect(await cafe.locator('.hielo-listbox__label').evaluate((label) => label.textContent)).toBe(
    '☕ Café / CAFE\u0301',
  );
  await expect(north.locator('mark')).toHaveCount(0);
  await expect(north.getByText('North station', { exact: true })).toBeVisible();
  await expect(entered).toBeVisible();
  await expect(entered.locator('mark')).toHaveCount(0);

  await input.fill('');
  await expect(cafe).toBeVisible();
  await expect(cafe.locator('mark')).toHaveCount(0);
  await expect(cafe.getByText('☕ Café / CAFE\u0301', { exact: true })).toBeVisible();
  await input.fill('CAFE');
  await input.press('ArrowDown');
  await input.press('ArrowDown');
  await expect(cafe).toHaveAttribute('aria-selected', 'true');
  await input.press('Enter');
  await expect(input).toHaveValue('cafe');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});

test('Autosuggest keeps the typed draft and picks the original value from a decorated row', async ({
  page,
}) => {
  const scope = await open(page);
  const input = scope.getByRole('combobox', { name: 'Decorated station', exact: true });
  const list = scope.getByRole('listbox', { name: 'Decorated station', exact: true });
  const options = list.getByRole('option');
  const entered = options.first();
  const north = options.filter({ has: page.getByText('NORTH', { exact: true }) });
  const count = input.locator('..').locator('.hielo-choice-result-count[aria-live="polite"]');

  await input.fill('Nor');
  await expect(options).toHaveCount(2);
  await expect(entered).toHaveText('Use "Nor"');
  await expect(entered).toHaveAccessibleName('Use "Nor"');
  await expect(entered.locator('strong, small')).toHaveCount(0);
  await expect(north.getByText('NORTH', { exact: true })).toBeVisible();
  await expect(north).toHaveAccessibleName('North station');
  await expect(count).toHaveText('1 match');

  await page.keyboard.press('ArrowDown');
  await expect(entered).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(north).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute('aria-activedescendant', (await north.getAttribute('id'))!);
  await expect(input).toHaveValue('Nor');
  await expect(input).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('north');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});

test('Select chooses by keyboard across groups and keeps identity under a repeated label', async ({
  page,
}) => {
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => active(select)).toBe('Pocket 3 2 × Pt100, 1 Hz');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(select)).toBe('Ridge 5 Europe, 4 × Pt100');
  await page.keyboard.press('Enter');
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  await expect(select).toBeFocused();
  await expect(select).toHaveText('Ridge 5');
  await expect(scope.getByTestId('choice-sensor')).toHaveText('ridge-5-eu');
  // Reopening lands on the chosen option, not the other one with the same label.
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(select)).toBe('Ridge 5 Europe, 4 × Pt100');
  await expect(
    page.getByRole('listbox', { name: 'Sensor model' }).getByRole('option', { selected: true }),
  ).toHaveAttribute('data-value', 'ridge-5-eu');
});

test("a disabled option is reached, shows its reason and can't be chosen", async ({ page }) => {
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => active(select)).toBe('Ridge Pro Not offered in this region');
  const metal = page.locator('[role="option"][data-value="ridge-pro"]');
  await expect(metal).toHaveAttribute('aria-disabled', 'true');
  await expect(metal.getByText('Not offered in this region')).toBeVisible();
  await expect(metal.getByText('Unavailable', { exact: true })).toBeVisible();
  await expect(metal).toHaveAccessibleName(/^Ridge Pro(?: Not offered in this region)?$/);
  await expect(metal).toHaveAccessibleDescription('Not offered in this region');
  await page.keyboard.press('Enter');
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  await expect(scope.getByTestId('choice-sensor')).toHaveText('');
  await page.keyboard.press('Escape');
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  await expect(select).toBeFocused();
});

test('a press outside closes the list without changing the choice', async ({ page }) => {
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  await select.click();
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('heading', { name: 'Choice controls' }).click();
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  await expect(scope.getByTestId('choice-sensor')).toHaveText('');
});

test('Multiselect toggles by keyboard over server results and keeps chosen tokens', async ({
  page,
}) => {
  const scope = await open(page);
  const tags = scope.getByRole('combobox', { name: 'Tags' });
  const listbox = page.getByRole('listbox', { name: 'Tags' });
  // A press opens the filtered list before anything is typed, with focus in the field.
  await tags.click();
  await expect(tags).toHaveAttribute('aria-expanded', 'true');
  await expect(tags).toBeFocused();
  await expect(listbox.getByRole('option')).toHaveCount(5);
  await page.keyboard.press('Escape');
  // The filter is a text field: Space types and the caret moves.
  await page.keyboard.type('team');
  await page.keyboard.press('Space');
  await expect(tags).toHaveValue('team ');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('x');
  await expect(tags).toHaveValue('teamx ');
  await tags.fill('team');
  await expect(listbox.getByRole('option')).toHaveCount(2);
  await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(tags).toHaveAttribute('aria-expanded', 'true');
  // Moving the highlight does not change the selection.
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => active(tags)).toBe('team:storage');
  await expect(listbox.getByRole('option', { selected: true })).toHaveCount(2);
  await page.keyboard.press('Enter');
  await expect(listbox.getByRole('option', { selected: true })).toHaveCount(1);
  // env:prod is not among these results, yet its token stays.
  const tokens = tags.locator('xpath=ancestor::form').getByRole('list', { name: 'Chosen options' });
  await expect(tokens.getByRole('button', { name: /^Remove / })).toHaveCount(2);
  await expect(tokens.getByRole('button', { name: 'Remove env:prod' })).toBeVisible();
  await expect(tokens.getByRole('button', { name: 'Remove team:compute' })).toBeVisible();
  await expect(tokens.locator('..')).toHaveCSS('padding', '0px');
  await page.keyboard.press('Escape');
  expect(await submitted(scope)).toContain('tags=env%3Aprod&tags=team%3Acompute');
});

test('Multiselect waits for IME composition and requests the finished filter once', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium to drive native composition events');
  const scope = await open(page);
  const tags = scope.getByRole('combobox', { name: 'Tags' });
  const list = page.getByRole('listbox', { name: 'Tags' });
  const count = tags.locator('..').locator('.hielo-choice-result-count[aria-live="polite"]');
  const options = list.getByRole('option');
  await tags.click();
  await expect(options).toHaveCount(5);
  await expect(count).toHaveText('5 matches');

  // The Tags fixture starts a new load for each changed manual-filter query.
  await list.evaluate((element) => {
    let loads = 0;
    element.dataset.filterLoads = '0';
    new MutationObserver((records) => {
      loads += records.filter(({ oldValue }) => oldValue === null).length;
      element.dataset.filterLoads = String(loads);
    }).observe(element, { attributeFilter: ['aria-busy'], attributeOldValue: true });
  });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const ime = await page.context().newCDPSession(page);
  await ime.send('Input.imeSetComposition', { text: 'tea', selectionStart: 3, selectionEnd: 3 });
  await expect(tags).toHaveValue('tea');
  await page.clock.runFor(200);
  expect.soft(await list.getAttribute('data-filter-loads'), 'no load during composition').toBe('0');
  expect.soft(await options.count(), 'unfiltered options remain during composition').toBe(5);
  await expect(count).toHaveText('5 matches');

  await ime.send('Input.insertText', { text: 'team:comp' });
  await expect(count).toBeEmpty();
  await page.clock.runFor(300);
  await expect(tags).toHaveValue('team:comp');
  await expect(options).toHaveText(['team:compute']);
  await expect(count, 'the settled Tags query announces its real option count').toHaveText(
    '1 match',
  );
  expect
    .soft(await list.getAttribute('data-filter-loads'), 'one load for the finished filter')
    .toBe('1');
  await expect(scope.getByRole('button', { name: 'Remove env:prod' })).toBeVisible();

  await tags.press('End');
  await ime.send('Input.imeSetComposition', { text: 'x', selectionStart: 1, selectionEnd: 1 });
  await expect(tags).toHaveValue('team:compx');
  await ime.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  await page.clock.runFor(200);
  await expect(tags).toHaveValue('team:comp');
  await expect(options).toHaveText(['team:compute']);
  await expect(count).toHaveText('1 match');
  expect
    .soft(await list.getAttribute('data-filter-loads'), 'cancelling leaves the query alone')
    .toBe('1');

  await scope.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(tags).toHaveValue('');
  await expect(tags).toHaveAttribute('aria-expanded', 'false');
  await page.clock.runFor(200);
  await tags.press('ArrowDown');
  await expect(options).toHaveCount(5);
  await expect.poll(() => active(tags)).toBe('env:prod');
});

test('Autosuggest announces accepted queries without publishing an IME draft', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium to drive native composition events');
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const scope = await open(page);
  const region = scope.getByRole('combobox', { name: 'Region', exact: true });
  const list = page.getByRole('listbox', { name: 'Region', exact: true });
  const count = region.locator('..').locator('.hielo-choice-result-count[aria-live="polite"]');
  const status = list.locator('..').getByRole('status');
  await region.press('ArrowDown');
  await page.clock.runFor(500);
  await expect(list.getByRole('option')).toHaveCount(3);
  await expect(count).toHaveText('3 matches');

  const ime = await page.context().newCDPSession(page);
  try {
    await ime.send('Input.imeSetComposition', { text: 'vir', selectionStart: 3, selectionEnd: 3 });
    await expect(region).toHaveValue('vir');
    await page.clock.runFor(500);
    await expect(list.getByRole('option'), 'IME draft leaked into the accepted search').toHaveCount(
      3,
    );
    await expect(count).toHaveText('3 matches');
    await expect(status).toBeEmpty();

    await ime.send('Input.insertText', { text: 'EUROPE' });
    await expect(status).toHaveText('Loading');
    await expect(count).toBeEmpty();
    await page.clock.runFor(500);
    await expect(region).toHaveValue('EUROPE');
    await expect(list.getByRole('option')).toHaveText(['Europe (Ireland)', 'Europe (Frankfurt)']);
    await expect(count).toHaveText('2 matches');
  } finally {
    await ime.detach();
  }
  await scope.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(region).toHaveValue('');
  await expect(region).toHaveAttribute('aria-expanded', 'false');
});

test('localized Autosuggest counts the supplied suggestions across groups', async ({ page }) => {
  const scope = await open(page);
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('fr-FR');
  const assignee = scope.getByRole('combobox', { name: 'Responsable', exact: true });
  const list = page.getByRole('listbox', { name: 'Responsable', exact: true });
  await assignee.fill('sa');
  await expect(list.getByRole('option')).toHaveCount(3);
  await expect(list.getByRole('option', { name: 'Sam Okafor', exact: true })).toHaveCount(1);
  await expect(list.getByRole('option', { name: 'Samira Haddad', exact: true })).toHaveCount(1);
  const count = assignee.locator('..').locator('.hielo-choice-result-count[aria-live="polite"]');
  await expect(count).toHaveText('2 résultats');

  await assignee.fill('zzz');
  await expect(list.getByRole('option')).toHaveCount(1);
  const status = list.locator('..').getByRole('status');
  await expect(status).toHaveText('Aucun résultat');
  await expect(status).toHaveAttribute('aria-live', 'off');
  await expect(count).toHaveText('0 résultat');
});

test('an active option that leaves the results is not picked by Enter', async ({ page }) => {
  const scope = await open(page);
  const tags = scope.getByRole('combobox', { name: 'Tags' });
  const listbox = page.getByRole('listbox', { name: 'Tags' });
  await tags.focus();
  await page.keyboard.type('env');
  await expect(listbox.getByRole('option')).toHaveCount(2);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(tags)).toBe('env:staging');
  await page.keyboard.type(':p');
  await expect(listbox.getByRole('option')).toHaveCount(1);
  await expect(tags).not.toHaveAttribute('aria-activedescendant', /./);
  await page.keyboard.press('Enter');
  await expect(listbox.getByRole('option', { selected: true })).toHaveAttribute(
    'data-value',
    'env:prod',
  );
});

test('Autosuggest loads, fails with a keyboard Retry, shows no match and writes the value', async ({
  page,
}) => {
  const scope = await open(page);
  const region = scope.getByRole('combobox', { name: 'Region', exact: true });
  // The example loads regions once on mount; that load must end before the next one is made
  // to fail, or it consumes the failure itself.
  const listId = (await region.getAttribute('aria-controls'))!;
  const panel = page.locator(`[id="${listId.replace(/-listbox$/, '-panel')}"]`);
  const listbox = panel.getByRole('listbox', { name: 'Region', exact: true });
  const status = panel.getByRole('status');
  const retry = panel.getByRole('button', { name: 'Retry', exact: true });
  const count = region.locator('..').locator('.hielo-choice-result-count[aria-live="polite"]');
  await expect(page.locator(`[id="${listId}"] [role="option"]`)).toHaveCount(3);
  await scope.getByRole('button', { name: 'Fail the next region load' }).click();
  await region.fill('us');
  await expect(status).toHaveText("Couldn't load options.");
  await expect(status).not.toHaveAttribute('aria-live', 'off');
  await expect(count).toBeEmpty();
  await pressTab(page);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(region).toBeFocused();
  await expect(region).toHaveValue('us');
  await expect(listbox.getByRole('option')).toHaveText(['US East (Virginia)']);
  await expect(count).toHaveText('1 match');
  // Escape on Retry closes the list and returns focus to the input.
  await scope.getByRole('button', { name: 'Fail the next region load', exact: true }).click();
  await region.fill('eu');
  await expect(retry).toBeVisible();
  await pressTab(page);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(region, 'Escape on Retry left the list open').toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(region, 'Escape on Retry did not return focus').toBeFocused();
  const unmatched = ' zzz ';
  const emptyText = 'No regions match. Enter a code such as <region-code>.';
  await region.fill(unmatched);
  await expect(status, 'Region should show the literal no-match text').toHaveText(emptyText);
  await expect(status).toHaveAttribute('aria-live', 'off');
  await expect(count).toHaveText(`0 matches. ${emptyText}`);
  await expect(listbox.getByRole('option')).toHaveCount(0);
  expect(new URLSearchParams(await submitted(scope)).get('region')).toBe(unmatched);
  await region.fill('europe');
  await expect(listbox.getByRole('option')).toHaveCount(2);
  await expect(status).toHaveText('');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(region).toHaveValue('eu-west-1');
  await expect(region).toHaveAttribute('aria-expanded', 'false');
  await region.fill('europe');
  await expect(region).toHaveAttribute('aria-expanded', 'true');
  await pressTab(page);
  await expect(scope.getByRole('button', { name: 'Fail the next region load' })).toBeFocused();
  await expect(region).toHaveAttribute('aria-expanded', 'false');
  await expect(region).toHaveValue('europe');
});

test('paged Autosuggest keeps the active option through a keyboard retry and overlap', async ({
  page,
}) => {
  const scope = await open(page);
  const input = scope.getByRole('combobox', { name: 'Paged regions' });
  const list = scope.getByRole('listbox', { name: 'Paged regions' });
  const options = list.getByRole('option');

  await input.fill('Europe');
  await expect(options).toHaveText(['Europe (Ireland)', 'Europe (London)']);
  await input.press('ArrowDown');
  await input.press('ArrowDown');
  await expect.poll(() => active(input)).toBe('Europe (London)');

  await pressTab(page);
  await expect(scope.getByRole('button', { name: 'Load more', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(input).toBeFocused();
  await expect.poll(() => active(input)).toBe('Europe (London)');
  await expect(scope.getByText("Couldn't load options.", { exact: true })).toBeVisible();

  await pressTab(page);
  await expect(scope.getByRole('button', { name: 'Retry', exact: true })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(input).toBeFocused();
  await expect(options).toHaveText(['Europe (Ireland)', 'Europe (London)', 'Europe (Paris)']);
  await expect.poll(() => active(input)).toBe('Europe (London)');
  await expect(scope.getByRole('button', { name: 'Load more', exact: true })).toHaveCount(0);
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('eu-west-3');
});

async function agentAutosuggest(page: Page) {
  const scope = await open(page);
  const input = scope.getByRole('combobox', { name: 'Build agent', exact: true });
  const list = page.locator(`[id="${await input.getAttribute('aria-controls')}"]`);
  const panel = list.locator('..');
  const refresh = panel.getByRole('button', { name: 'Refresh agent directory', exact: true });
  return { scope, input, list, panel, refresh };
}

function activeAgent(input: Locator): Promise<string | null> {
  return input.evaluate((element) => {
    const list = document.getElementById(element.getAttribute('aria-controls') ?? '');
    const row = document.getElementById(element.getAttribute('aria-activedescendant') ?? '');
    return row && list?.contains(row) ? row.getAttribute('data-value') : null;
  });
}

async function rowInView(scrollport: Locator, row: Locator): Promise<boolean> {
  const [view, target] = await Promise.all([
    scrollport.evaluate((element) => {
      const top = element.getBoundingClientRect().top + element.clientTop;
      return { top, bottom: top + element.clientHeight };
    }),
    row.boundingBox(),
  ]);
  // WebKit rounds scroll offsets to whole pixels.
  return target !== null && target.y >= view.top - 1 && target.y + target.height <= view.bottom + 1;
}

test('windowed Autosuggest reveals grouped options and keeps native editing', async ({ page }) => {
  const { scope, input, list, panel } = await agentAutosuggest(page);
  const region = scope.getByRole('combobox', { name: 'Region', exact: true });
  const defaultList = page.locator(`[id="${await region.getAttribute('aria-controls')}"]`);
  await region.fill('europe');
  await expect(defaultList.locator('[role="option"]')).toHaveCount(2);
  await expect(defaultList, 'Region windowed without opt-in').not.toHaveClass(
    /hielo-listbox--virtual/,
  );

  await input.fill('agent');
  await expect.poll(() => list.locator('[role="option"]').count()).toBeGreaterThan(1);
  expect(
    await list.locator('[role="option"]').count(),
    'Autosuggest mounted the full directory',
  ).toBeLessThan(40);
  expect(
    await list.evaluate((element) => element.scrollHeight - element.clientHeight),
  ).toBeGreaterThan(0);
  const last = list.locator('[data-value="agent-1000"]');
  await expect(last).toHaveCount(0);
  await page.keyboard.press('ArrowUp');
  await expect
    .poll(() => activeAgent(input), {
      message: 'The active agent is missing from the controlled list',
    })
    .toBe('agent-1000');
  await expect
    .poll(() => rowInView(list, last), {
      message: 'Arrow Up left the final agent clipped by the list',
    })
    .toBe(true);
  await expect.poll(() => rowInView(panel, last)).toBe(true);
  expect(await panel.evaluate((element) => element.scrollTop)).toBe(0);
  await expect(input).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('agent-1000');
  await expect(input).toBeFocused();

  await input.fill('Windows agent');
  await input.evaluate((element: HTMLInputElement) => element.setSelectionRange(7, 7));
  await page.keyboard.press('Space');
  await expect(input, 'The windowed field ate a printable Space').toHaveValue('Windows  agent');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => activeAgent(input)).toBe('agent-750');
  const retired = list
    .getByRole('group', { name: 'Windows pool' })
    .locator('[data-value="agent-750"]');
  await expect(retired, 'The retired agent lost its windowed group or ordinal').toHaveAttribute(
    'aria-posinset',
    '250',
  );
  await expect(retired).toHaveAttribute('aria-setsize', '250');
  await expect(retired).toHaveAttribute('aria-disabled', 'true');
  await expect(retired).toHaveAccessibleDescription('Retired');
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('Windows agent');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(input).toBeFocused();
});

test('Autosuggest lets the keyboard reach a dropdown footer action without picking an option', async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const { scope, input, list, refresh } = await agentAutosuggest(page);
  const next = scope.getByRole('combobox', { name: 'Sampling sites', exact: true });
  const draft = 'agent';
  const supplied = list.getByRole('option', { name: 'Build agent', exact: true });
  await expect(refresh).toBeHidden();
  await input.fill(draft);
  await expect(list.getByRole('option', { selected: true })).toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => activeAgent(input)).toBe('agent-1');

  await pressTab(page);
  await expect(refresh, 'Tab did not reach the footer of the open Autosuggest').toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(list.getByRole('button')).toHaveCount(0);
  await expect(supplied).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(refresh).toBeFocused();
  await expect(input).toHaveValue(draft);
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await page.clock.runFor(1000);
  await expect(supplied).toHaveCount(1);
  await pressTab(page, { shift: true });
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'true');

  await pressTab(page);
  await expect(refresh).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).toHaveValue(draft);
  await expect(refresh).toBeHidden();

  await page.keyboard.press('ArrowDown');
  await pressTab(page);
  await expect(refresh).toBeFocused();
  await pressTab(page);
  await expect(next).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).toHaveValue(draft);
});

test('windowed Autosuggest reveals the active option after a queued wheel scroll', async ({
  page,
}) => {
  const settle = () =>
    page.evaluate(async () => {
      // Let the virtual rows finish measuring after each setup reveal.
      for (let frame = 0; frame < 10; frame += 1) {
        await new Promise(requestAnimationFrame);
      }
    });
  await page.setViewportSize({ width: 900, height: 200 });
  const { input, list, panel } = await agentAutosuggest(page);
  await input.fill('agent');
  await input.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await page.keyboard.press('ArrowUp');
  await page.setViewportSize({ width: 900, height: 214 });
  await input.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await page.keyboard.press('ArrowDown');
  await settle();
  await page.keyboard.press('ArrowDown');
  await settle();
  const last = list.locator('[data-value="agent-1000"]');
  await expect.poll(() => rowInView(list, last)).toBe(true);
  await expect.poll(() => rowInView(panel, last)).toBe(true);
  const activeId = (await input.getAttribute('aria-activedescendant'))!;

  const inner = (await list.boundingBox())!;
  const outer = (await panel.boundingBox())!;
  expect(inner.height).toBeGreaterThan(outer.height);
  expect((await last.boundingBox())!.height).toBeLessThan(outer.height);
  expect(
    await list.evaluate((element) => element.scrollHeight - element.clientHeight),
  ).toBeGreaterThan(0);
  expect(
    await panel.evaluate((element) => element.scrollHeight - element.clientHeight),
  ).toBeGreaterThan(0);
  await page.mouse.move(
    inner.x + inner.width / 2,
    (Math.max(inner.y, outer.y) + Math.min(inner.y + inner.height, outer.y + outer.height)) / 2,
  );
  const wheelMovedList = await list.evaluateHandle((element) => {
    const start = element.scrollTop;
    let moved = false;
    element.addEventListener('scroll', () => {
      moved ||= element.scrollTop < start - 1;
    });
    return () => moved;
  });
  await page.mouse.wheel(0, -125);
  await page.keyboard.press('ArrowDown');

  await expect.poll(() => wheelMovedList.evaluate((moved) => moved())).toBe(true);
  await expect.poll(() => rowInView(list, last)).toBe(true);
  await expect(input).toHaveAttribute('aria-activedescendant', activeId);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('agent');
  await expect
    .poll(() => rowInView(panel, last), {
      message: 'Queued wheel scroll left the active agent clipped by the panel',
    })
    .toBe(true);
});

test('windowed Autosuggest reveals a pinned option in both short scrollports', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 200 });
  const { scope, input, list, panel, refresh } = await agentAutosuggest(page);
  // Match the virtualizer's 32px estimate so measuring a newly mounted heading cannot
  // independently adjust the inner scroll offset during the refresh.
  await page.addStyleTag({
    content: `[id="${await list.getAttribute('id')}"] [data-index] {
      box-sizing: border-box;
      block-size: 32px;
      padding-block: 4px;
    }`,
  });
  await scope.evaluate((element: HTMLElement) => {
    element.style.maxBlockSize = '120px';
    element.style.overflow = 'auto';
    element.scrollIntoView({ block: 'center' });
  });
  await input.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  await input.fill('agent');
  await page.keyboard.press('ArrowUp');
  const last = list.locator('[data-value="agent-1000"]');
  await expect.poll(() => rowInView(list, last)).toBe(true);
  await expect.poll(() => rowInView(panel, last)).toBe(true);
  const [listHeight, panelHeight] = await Promise.all([
    list.evaluate((element) => element.clientHeight),
    panel.evaluate((element) => element.clientHeight),
  ]);
  expect(listHeight).toBeGreaterThan(panelHeight);
  expect((await last.boundingBox())?.height).toBeLessThan(panelHeight);
  expect(
    await list.evaluate((element) => element.scrollHeight - element.clientHeight),
  ).toBeGreaterThan(0);
  expect(
    await panel.evaluate((element) => element.scrollHeight - element.clientHeight),
  ).toBeGreaterThan(0);
  const offsets = () => scope.evaluate((element) => [window.scrollY, element.scrollTop]);
  const baseline = await offsets();
  expect(baseline[1]).toBeGreaterThan(0);

  await panel.evaluate((element) => (element.scrollTop = 0));
  await expect.poll(() => rowInView(panel, last)).toBe(false);
  await expect.poll(() => rowInView(list, last)).toBe(true);
  await expect.poll(() => activeAgent(input)).toBe('agent-1000');
  await page.keyboard.press('ArrowDown');
  await expect
    .poll(() => rowInView(panel, last), {
      message: 'Clamped Down left the agent clipped by the panel',
    })
    .toBe(true);

  await list.evaluate(async (element) => {
    // The list can keep adjusting for six frames as its rows are measured after a reveal.
    for (let frame = 0; frame <= 6; frame += 1) {
      await new Promise((next) => requestAnimationFrame(next));
    }
    // Deliver the setup scroll before the key starts a new reveal.
    await new Promise<void>((resolve) => {
      element.addEventListener('scroll', () => resolve(), { once: true });
      element.scrollTop = 0;
    });
  });
  await expect.poll(() => rowInView(list, last)).toBe(false);
  await expect.poll(() => activeAgent(input)).toBe('agent-1000');
  await page.keyboard.press('ArrowDown');
  await expect
    .poll(() => rowInView(list, last), {
      message: 'Clamped Down left the agent clipped by the list',
    })
    .toBe(true);
  await expect.poll(() => rowInView(panel, last)).toBe(true);
  await expect.poll(offsets).toEqual(baseline);
  await expect(input).toBeFocused();

  // Keep room for a new heading inside the list, but less than a heading below the active
  // row inside the panel. The directory refresh keeps the flattened option order.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await pressTab(page);
  await expect(refresh, 'Tab stopped before Refresh in the overflowing dropdown').toBeFocused();
  await page.keyboard.press('Enter');
  await pressTab(page, { shift: true });
  await expect(input).toBeFocused();
  await panel.evaluate((element: HTMLElement) => (element.style.maxBlockSize = '48px'));
  await list.evaluate((element: HTMLElement) =>
    element.style.setProperty('overflow-anchor', 'none'),
  );
  await input.fill('Windows agent');
  for (let move = 0; move < 5; move += 1) await page.keyboard.press('ArrowUp');
  await page.clock.runFor(200);
  const moving = list.locator('[data-value="agent-746"]');
  await expect(moving).toHaveAttribute('aria-posinset', '246');
  await expect.poll(() => activeAgent(input)).toBe('agent-746');
  const activeId = (await input.getAttribute('aria-activedescendant'))!;
  const layout = () =>
    moving.evaluate((row) => {
      const listbox = row.closest<HTMLElement>('[role="listbox"]')!;
      const popup = listbox.parentElement!;
      const box = row.getBoundingClientRect();
      return {
        position: box.top - listbox.getBoundingClientRect().top,
        panelRoom:
          popup.getBoundingClientRect().top + popup.clientTop + popup.clientHeight - box.bottom,
        listRoom:
          listbox.getBoundingClientRect().top +
          listbox.clientTop +
          listbox.clientHeight -
          box.bottom,
        listScroll: listbox.scrollTop,
      };
    });
  await panel.evaluate((element) => (element.scrollTop = 0));
  await page.clock.runFor(100);
  let before = await layout();
  // Moving the inner window can measure a different set of rows. Correct from the
  // resulting geometry until the active row is near the panel edge.
  for (let attempt = 0; attempt < 4 && (before.panelRoom < 0 || before.panelRoom >= 6); attempt++) {
    await list.evaluate((element, delta) => (element.scrollTop += delta), 3 - before.panelRoom);
    await page.clock.runFor(100);
    before = await layout();
  }
  expect(before.panelRoom).toBeGreaterThanOrEqual(0);
  expect(before.panelRoom).toBeLessThan(6);
  expect(before.listRoom).toBeGreaterThan(35);
  await expect.poll(() => rowInView(panel, moving)).toBe(true);

  await page.clock.runFor(1000);
  await expect(moving).toHaveAttribute('aria-posinset', '1');
  await page.clock.runFor(150);
  await expect(input).toHaveAttribute('aria-activedescendant', activeId);
  await expect.poll(() => activeAgent(input)).toBe('agent-746');
  const after = await layout();
  expect(after.position - before.position).toBeGreaterThan(6);
  expect(after.listScroll).toBe(before.listScroll);
  await expect.poll(() => rowInView(list, moving)).toBe(true);
  await expect
    .poll(() => rowInView(panel, moving), {
      message: 'A same-index directory refresh left the active agent clipped by the panel',
    })
    .toBe(true);
});

test('windowed Autosuggest leaves room for no matches and accepts the exact entered text', async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const { input, list, panel, refresh } = await agentAutosuggest(page);
  const text = ' new-agent ';
  await input.fill(text);
  await expect(list, 'Entered-only results kept a window').not.toHaveClass(
    /hielo-listbox--virtual/,
  );
  await expect(panel.getByRole('status')).toHaveText('No build agents match. Enter an agent code.');
  await expect(list.getByRole('option')).toHaveText('Use " new-agent "');
  expect(await input.getAttribute('aria-activedescendant')).toBeNull();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => activeAgent(input)).toBe(text);
  await page.keyboard.press('Enter');
  await expect(input, 'Picking the entered option changed the raw text').toHaveValue(text);
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await expect(input).toBeFocused();

  await input.fill('agent');
  await expect(list).toHaveClass(/hielo-listbox--virtual/);
  await page.keyboard.press('ArrowDown');
  const suggestion = list.locator('[data-value="agent"]');
  await expect(suggestion).toHaveAccessibleName('Use "agent"');
  await expect.poll(() => activeAgent(input)).toBe('agent');
  await pressTab(page);
  await expect(refresh).toBeFocused();
  await page.keyboard.press('Enter');
  await pressTab(page, { shift: true });
  await expect(input).toBeFocused();

  // A real suggestion now occupies the entered option's slot in the same window.
  await page.clock.runFor(1000);
  await expect(suggestion).toHaveAccessibleName('Build agent');
  await expect(list).toHaveClass(/hielo-listbox--virtual/);
  await expect
    .poll(() => input.getAttribute('aria-activedescendant'), {
      message: 'The real suggestion inherited the entered option’s active IDREF',
    })
    .toBeNull();
  await page.keyboard.press('Enter');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => activeAgent(input)).toBe('agent');
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('agent');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
});

test('Autosuggest offers the typed text as its first option once the list is idle', async ({
  page,
}) => {
  // The page clock stands still, so each directory refresh ends exactly when the test says.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const scope = await open(page);
  const assignee = scope.getByRole('combobox', { name: 'Assignee', exact: true });
  const options = page.getByRole('listbox', { name: 'Assignee', exact: true }).getByRole('option');
  const assigned = scope.getByTestId('choice-assigned');
  const panel = async () =>
    page.locator(
      `[id="${(await assignee.getAttribute('aria-controls'))!.replace(/-listbox$/, '-panel')}"]`,
    );
  // The options' own names: the caller's label snippet is hidden from assistive technology.
  const current = () =>
    assignee.evaluate((element) => {
      const id = element.getAttribute('aria-activedescendant');
      return (id && document.getElementById(id)?.getAttribute('aria-label')) || 'none';
    });
  const type = async (text: string) => {
    await assignee.fill(text);
    await page.clock.runFor(150);
  };
  // While the directory loads, only its status shows; the typed text is offered once it is idle.
  await assignee.fill('sa');
  await expect((await panel()).getByRole('status')).toHaveText('Loading');
  await expect(options, 'the typed text was offered while loading').toHaveCount(0);
  await page.clock.runFor(150);
  await expect(options, 'the typed text was not offered first').toHaveText([
    /^Use "sa"/,
    'Sam Okafor @sam',
    'Samira Haddad @samira',
  ]);
  // The caller's snippet renders the suggestions, never the typed text.
  await expect(options.first(), 'the caller snippet rendered the typed text').toHaveText(
    'Use "sa"',
  );
  await expect(options.first()).toHaveAccessibleName('Use "sa"');
  // First is not active: Enter after typing picks nothing; Down then Enter picks the typed text.
  expect(await current(), 'the typed text was active before any key').toBe('none');
  await page.keyboard.press('Enter');
  await expect(assigned, 'Enter after typing picked a row').toHaveText('null');
  await page.keyboard.press('ArrowDown');
  await expect.poll(current).toBe('Use "sa"');
  await page.keyboard.press('Enter');
  await expect(assignee).toHaveAttribute('aria-expanded', 'false');
  await expect(assignee).toHaveValue('sa');
  await expect(assignee).toBeFocused();
  await expect(assigned).toHaveText('{"value":"sa","label":"Use \\"sa\\""}');
  // Down reopens past the picked row; a suggestion's pick keeps its own fields.
  await page.keyboard.press('ArrowDown');
  await expect.poll(current).toBe('Sam Okafor');
  await type('ana');
  await expect(options).toHaveText(['Ana Lima @ana Platform']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(assigned, 'a suggestion pick lost its own fields').toHaveText(
    '{"value":"ana","label":"Ana Lima","description":"Platform"}',
  );
  // Any option's exact value withholds the row, even a grouped one that the text does not show.
  await type('lee');
  await expect((await panel()).getByRole('status')).toHaveText('No matches');
  await expect(options, 'the text of a hidden option was offered again').toHaveCount(0);
  // A matching label, another case and surrounding spaces are not an option's value.
  await type('Sam Okafor');
  await expect(options).toHaveText(['Use "Sam Okafor"', 'Sam Okafor @sam']);
  await type('ANA');
  await expect(options, 'another case withheld the typed text').toHaveText([
    'Use "ANA"',
    'Ana Lima @ana Platform',
  ]);
  await type(' sa ');
  await expect(options.first()).toHaveText('Use " sa "');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(assigned).toHaveText('{"value":" sa ","label":"Use \\" sa \\""}');
  // Blank text offers nothing; with no suggestion left, the row stands beside "No matches".
  await type('  ');
  await expect(options, 'blank text was offered').toHaveText([
    'Ana Lima @ana Platform',
    'Sam Okafor @sam',
    'Samira Haddad @samira',
    'L. Park @lee Left',
  ]);
  await type('kim');
  await expect(options).toHaveText(['Use "kim"']);
  await expect(
    (await panel()).getByRole('status'),
    'No matches was lost beside the typed text',
  ).toHaveText('No matches');
  // A member with that value joins while the active typed row is open: the real row replaces it
  // in place, inactive, so Enter picks nothing until a navigation key reaches it.
  await page.keyboard.press('ArrowDown');
  await expect.poll(current).toBe('Use "kim"');
  await page.clock.runFor(60_000);
  await expect(options).toHaveText(['Kim Ito @kim']);
  expect(await current(), 'a replacing row inherited the active state').toBe('none');
  await page.keyboard.press('Enter');
  await expect(assignee).toHaveAttribute('aria-expanded', 'true');
  await expect(assigned).toHaveText('{"value":" sa ","label":"Use \\" sa \\""}');
  await page.keyboard.press('ArrowDown');
  await expect.poll(current).toBe('Kim Ito');
});

test('the form submits exact values, drops removed and disabled ones, and resets', async ({
  page,
}) => {
  const scope = await open(page);
  const initial = await submitted(scope);
  expect(initial).toBe('tags=env%3Aprod&region=');
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await scope.getByRole('button', { name: 'Remove env:prod' }).click();
  expect(await submitted(scope)).toBe('sensor=ridge-5-us&region=');
  await scope.getByRole('button', { name: 'Reset' }).click();
  await expect(select).toHaveText('Choose an option');
  expect(await submitted(scope)).toBe(initial);
});

test('Select closes when disabled while Retry has focus and preserves its form value', async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  const listId = await select.getAttribute('aria-controls');
  const panel = page.locator(`[id="${listId?.replace(/-listbox$/, '-panel')}"]`);
  const retry = panel.getByRole('button', { name: 'Retry', exact: true });

  await select.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(select).toHaveText('Pocket 3');
  await scope.getByRole('button', { name: 'Refresh sensor access' }).click();
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await pressTab(page);
  await expect(retry).toBeFocused();
  await expect(select).toHaveAttribute('aria-expanded', 'true');

  await page.clock.runFor(1000);
  await expect(select).toBeDisabled();
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  await expect(select).not.toHaveAttribute('aria-activedescendant', /./);
  await expect(panel).toBeHidden();
  await expect
    .poll(() => panel.evaluate((element) => element.contains(element.ownerDocument.activeElement)))
    .toBe(false);
  await page.keyboard.press('Enter');
  expect(new URLSearchParams(await submitted(scope)).has('sensor')).toBe(false);

  await scope.getByRole('button', { name: 'Restore sensor access' }).click();
  await expect(select).toBeEnabled();
  await expect(select).toHaveAttribute('aria-expanded', 'false');
  await expect(select).toHaveText('Pocket 3');
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await pressTab(page);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(select).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(select)).toBe('Pocket 3 2 × Pt100, 1 Hz');
  expect(new URLSearchParams(await submitted(scope)).get('sensor')).toBe('pocket-3');
  await scope.getByRole('button', { name: 'Reset' }).click();
  await expect(select).toHaveText('Choose an option');
  expect(new URLSearchParams(await submitted(scope)).has('sensor')).toBe(false);
});

test('Select returns focus from Retry when its catalog recovers in the background', async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  const list = page.getByRole('listbox', { name: 'Sensor model' });
  const retry = scope.getByRole('button', { name: 'Retry', exact: true });

  await select.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(select).toHaveText('Pocket 3');
  await scope.getByRole('button', { name: 'Recover the sensor catalog in one second' }).click();
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await pressTab(page);
  await expect(retry).toBeFocused();

  await page.clock.runFor(1000);
  await expect(retry).toHaveCount(0);
  await expect(select).toHaveText('Pocket 3');
  expect(await choiceFocus(select)).toEqual({ focus: 'combobox', expanded: 'true' });
  await expect(list.getByRole('option', { selected: true })).toHaveAttribute(
    'data-value',
    'pocket-3',
  );
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  expect(new URLSearchParams(await submitted(scope)).get('sensor')).toBe('pocket-3');
});

test('Autosuggest returns focus from Retry during a background reload and keeps the query', async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const scope = await open(page);
  const region = scope.getByRole('combobox', { name: 'Region', exact: true });
  const listId = (await region.getAttribute('aria-controls'))!;
  const panel = page.locator(`[id="${listId.replace(/-listbox$/, '-panel')}"]`);
  const retry = panel.getByRole('button', { name: 'Retry', exact: true });

  await page.clock.runFor(300);
  await expect(page.locator(`[id="${listId}"] [role="option"]`)).toHaveCount(3);
  await scope.getByRole('button', { name: 'Fail the next region load' }).click();
  await scope.getByRole('button', { name: 'Retry the region load in one second' }).click();
  await region.fill('europe');
  await page.clock.runFor(300);
  await expect(retry).toBeVisible();
  await pressTab(page);
  await expect(retry).toBeFocused();

  await page.clock.runFor(700);
  await expect(retry).toHaveCount(0);
  await expect(region).toHaveValue('europe');
  expect(await choiceFocus(region)).toEqual({ focus: 'combobox', expanded: 'true' });
  await expect(panel.getByRole('status')).toHaveText('Loading');
  await page.clock.runFor(300);
  await expect(panel.getByRole('option')).toHaveText(['Europe (Ireland)', 'Europe (Frankfurt)']);
  await expect(region).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  expect(new URLSearchParams(await submitted(scope)).get('region')).toBe('europe');
});

test('removing tokens moves focus past a disabled one and across the overflow boundary', async ({
  page,
}) => {
  const scope = await open(page);
  const labels = scope.getByRole('list', { name: 'Labels' });
  const remove = labels.getByRole('button', { name: /^Remove / });
  await expect(remove).toHaveCount(3);
  const root = labels.locator('..');
  const gap = await root.evaluate((element) => getComputedStyle(element).columnGap);
  expect(Number.parseFloat(gap)).toBeGreaterThan(0);
  await expect(root).toHaveCSS('padding', gap);
  const toggle = root.getByRole('button', { name: 'Show 2 more' });
  await expect(toggle).toHaveCSS('user-select', 'none');
  await expect(labels.getByText('draft', { exact: true }).first()).not.toHaveCSS(
    'user-select',
    'none',
  );
  await expect(labels.getByText('Set by you', { exact: true })).not.toHaveCSS(
    'user-select',
    'none',
  );
  await remove.nth(1).focus();
  await pressTab(page);
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(remove).toHaveCount(5);
  await expect(root.getByRole('button', { name: 'Show fewer' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(remove).toHaveCount(3);
  // Two tokens share the label "draft"; each is described by its own text.
  await remove.first().focus();
  await expect(remove.first()).toHaveAccessibleDescription('draft Set by you');
  await page.keyboard.press('Enter');
  await expect(remove.first()).toBeFocused();
  await expect(remove.first()).toHaveAccessibleDescription('draft Set by a rule');
  // The next token is disabled, and the toggle goes as the count falls to the limit.
  await page.keyboard.press('Enter');
  await expect(labels.getByRole('button', { name: 'Remove archive' })).toBeFocused();
  await expect(scope.getByRole('button', { name: /^Show / })).toHaveCount(0);
  await expect(remove).toHaveCount(3);
});

test('a picker composed from OptionList is operated by keyboard and passes axe', async ({
  page,
}) => {
  const scope = await open(page);
  const find = scope.getByRole('textbox', { name: 'Find owner' });
  const owners = scope.getByRole('listbox', { name: 'Owner picker' });
  await find.focus();
  await pressTab(page);
  await expect(owners).toBeFocused();
  await expect.poll(() => active(owners)).toBe('Bo Chen Compute');
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(owners)).toBe('Bo Chen Billing');
  // Leaving and entering again starts on the chosen option, not the last one visited.
  await find.focus();
  await pressTab(page);
  await expect.poll(() => active(owners)).toBe('Bo Chen Compute');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(scope.getByTestId('choice-owner')).toHaveText('owner-3');
  // Filtering the chosen option away leaves the first shown option active on return.
  await find.fill('ana');
  await find.focus();
  await pressTab(page);
  await expect.poll(() => active(owners)).toBe('Ana Silva Storage');
  expect(await axeViolations(page, { choiceList: true })).toEqual([]);
});

test('OptionList returns keyboard focus when Retry starts a new owner lookup', async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const scope = await open(page);
  const find = scope.getByRole('textbox', { name: 'Find owner' });
  const owners = scope.getByRole('listbox', { name: 'Owner picker' });
  const status = owners.locator('..').getByRole('status');
  const retry = owners.locator('..').getByRole('button', { name: 'Retry', exact: true });
  const chosen = scope.getByTestId('choice-owner');

  await find.fill('bo');
  await expect(owners.getByRole('option', { selected: true })).toHaveAttribute(
    'data-value',
    'owner-2',
  );
  await scope.getByRole('button', { name: 'Fail owner lookup' }).click();
  await expect(status).toHaveText("Couldn't load options.");
  await find.focus();
  await pressTab(page);
  await expect(owners).toBeFocused();
  await pressTab(page);
  await expect(retry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('Loading');
  await expect(retry).toHaveCount(0);
  await expect(owners.getByRole('option')).toHaveCount(0);
  await expect(chosen).toHaveText('owner-2');
  await expect(find).toHaveValue('bo');
  await expect(owners, 'retiring Retry lost focus from the owner list').toBeFocused();

  await page.clock.runFor(300);
  await expect(owners.getByRole('option')).toHaveCount(2);
  await expect(owners).toBeFocused();
  await expect.poll(() => active(owners)).toBe('Bo Chen Compute');
  await expect(owners.getByRole('option', { selected: true })).toHaveAttribute(
    'data-value',
    'owner-2',
  );
  await expect(find).toHaveValue('bo');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(chosen).toHaveText('owner-3');
});

test('the example, its custom picker included, has no axe-detectable violation', async ({
  page,
}) => {
  await open(page);
  expect(await axeViolations(page)).toEqual([]);
});

test('an open Select list has no axe-detectable violation', async ({ page, browserName }) => {
  // Firefox stops the page when axe's aria-input-field-name rule runs with a choice list open,
  // even with the list and every combobox excluded (fixtures.ts).
  test.skip(browserName === 'firefox', 'Firefox stops the page under aria-input-field-name');
  const scope = await open(page);
  await scope.getByRole('combobox', { name: 'Sensor model' }).click();
  await expect(page.getByRole('listbox', { name: 'Sensor model' })).toBeVisible();
  expect(await axeViolations(page)).toEqual([]);
});

test('shared dropdown content brackets the listbox without becoming an option', async ({
  page,
}) => {
  const scope = await open(page);
  for (const [name, header, footer] of [
    ['Sensor model', 'Sensor catalog', 'Models vary by region.'],
    ['Tags', 'Environment tags', 'Choose any number of tags.'],
  ] as const) {
    const combobox = scope.getByRole('combobox', { name });
    await combobox.focus();
    await combobox.press('ArrowDown');
    await expect(combobox).toHaveAttribute('aria-expanded', 'true');
    const list = page.getByRole('listbox', { name });
    // Tags loads its results after the page opens; a list opened while they load has no
    // active option, so the key that moves to one waits for them.
    await expect(list.getByRole('option').first()).toBeVisible();
    await combobox.press('ArrowDown');
    await expect.poll(() => active(combobox)).not.toBe('none');
    const panel = list.locator('..');
    for (const content of [header, footer]) {
      const note = panel.getByText(content, { exact: true });
      await expect(note).toHaveCount(1);
      await expect(note).toBeVisible();
      await expect(list.getByText(content, { exact: true })).toHaveCount(0);
    }
    const order = await panel.evaluate((popup) =>
      Array.from(popup.children, (child) =>
        child.getAttribute('role') === 'listbox' ? 'listbox' : child.textContent?.trim(),
      ),
    );
    expect(order.indexOf(header)).toBeLessThan(order.indexOf('listbox'));
    expect(order.indexOf('listbox')).toBeLessThan(order.indexOf(footer));
    await expect(combobox).toBeFocused();
    await combobox.press('Escape');
    await expect(combobox).toHaveAttribute('aria-expanded', 'false');
    await expect(combobox).toBeFocused();
  }
});

test('dropdown header actions use Tab and Escape independently of option navigation', async ({
  page,
}) => {
  const scope = await open(page);
  const names = ['Primary sampling site', 'Backup sampling sites'] as const;
  for (const name of names) {
    const combobox = scope.getByRole('combobox', { name, exact: true });
    const list = scope.getByRole('listbox', { name, exact: true });
    const panel = list.locator('..');
    const action = panel.getByRole('button', { name: 'Reverse site order', exact: true });

    await combobox.press('ArrowDown');
    await expect(panel.getByRole('heading', { name: 'Sampling sites', exact: true })).toBeVisible();
    await expect(list.getByRole('heading')).toHaveCount(0);
    await expect(list.getByRole('button')).toHaveCount(0);
    await expect.poll(() => active(combobox)).toBe('Site 1');

    await pressTab(page);
    await expect(action).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => active(combobox)).toBe('Site 1');
    await page.keyboard.press('Enter');
    await expect(action).toHaveAttribute('aria-pressed', 'true');
    await expect(action).toBeFocused();
    await expect(list.getByRole('option', { selected: true })).toHaveCount(0);
    await expect.poll(() => active(combobox)).toBe('Site 1');

    await pressTab(page, { shift: true });
    await expect(combobox).toBeFocused();
    await expect(combobox).toHaveAttribute('aria-expanded', 'true');
    await combobox.press('Escape');
    await combobox.press('ArrowDown');
    await expect.poll(() => active(combobox)).toBe('Site 30');
    await pressTab(page);
    await expect(action).toBeFocused();
    await page.keyboard.press('Space');
    await expect(action).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Escape');
    await expect(combobox).toBeFocused();
    await expect(combobox).toHaveAttribute('aria-expanded', 'false');
  }

  const primary = scope.getByRole('combobox', { name: names[0], exact: true });
  await primary.press('ArrowDown');
  await pressTab(page);
  await pressTab(page);
  await expect(scope.getByRole('combobox', { name: names[1], exact: true })).toBeFocused();
  await expect(primary).toHaveAttribute('aria-expanded', 'false');
});

test('decorative option content keeps search, option identity and form values on canonical data', async ({
  page,
}) => {
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  await select.press('ArrowDown');
  await expect.poll(() => active(select)).toBe('Pocket 3 2 × Pt100, 1 Hz');
  await select.press('u');
  await expect.poll(() => active(select)).toBe('Pocket 3 2 × Pt100, 1 Hz');
  await select.press('Escape');

  const tags = scope.getByRole('combobox', { name: 'Tags' });
  const list = page.getByRole('listbox', { name: 'Tags' });
  await tags.fill('common');
  await expect(page.getByText('No matches', { exact: true })).toBeVisible();
  await tags.fill('cost');
  await expect(list.getByRole('option')).toHaveCount(1);
  const option = list.getByRole('option', { name: 'cost:shared', exact: true });
  await expect(option.getByText('Common', { exact: true })).toBeVisible();
  await expect(option).toHaveAttribute('data-value', 'cost:shared');
  await tags.press('ArrowDown');
  await expect.poll(() => active(tags)).toBe('cost:shared');
  await tags.press('Enter');
  await expect(tags).toBeFocused();
  await expect(option).toHaveAttribute('aria-selected', 'true');
  await tags.press('Escape');
  expect(await submitted(scope)).toContain('tags=env%3Aprod&tags=cost%3Ashared');
});

test('Multiselect can close after each option toggle and retain its filter', async ({ page }) => {
  const scope = await open(page);
  const name = 'Sampling sites with immediate close';
  const picker = scope.getByRole('combobox', { name, exact: true });
  const list = page.getByRole('listbox', { name, exact: true });
  const site = list.getByRole('option', { name: 'Site 2', exact: true });
  const token = scope
    .locator('.hielo-multiselect')
    .filter({ has: page.getByRole('combobox', { name, exact: true }) })
    .getByRole('button', { name: 'Remove Site 2', exact: true });

  // WebKit does not scroll a field into view when it is filled, and its list is placed against it.
  await picker.scrollIntoViewIfNeeded();
  await picker.fill('Site 2');
  await expect(list).toHaveAttribute('aria-multiselectable', 'true');
  await picker.press('ArrowDown');
  await picker.press('Enter');
  await expect(token).toBeVisible();
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await expect(picker).toBeFocused();
  await expect(picker).toHaveValue('Site 2');

  await picker.press('ArrowDown');
  await expect(site).toHaveAttribute('aria-selected', 'true');
  await expect(list.getByRole('option', { name: 'Site 1', exact: true })).toHaveCount(0);
  await site.click();
  await expect(token).toHaveCount(0);
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await expect(picker).toBeFocused();
  await expect(picker).toHaveValue('Site 2');

  await picker.press('ArrowDown');
  await picker.press('Escape');
  await expect(picker).toHaveValue('Site 2');
  await expect(picker).toHaveAttribute('aria-expanded', 'false');
  await picker.press('Escape');
  await expect(picker).toHaveValue('');
});

test('inline Multiselect tokens wrap in a narrow control and keep keyboard focus on removal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const scope = await open(page);
  const name = 'Sites with inline tokens';
  const control = scope.getByRole('combobox', { name, exact: true });
  const frame = control.locator('..');
  const tokens = frame.getByRole('list', { name: 'Chosen options' });
  const first = tokens.getByRole('button', { name: 'Remove Site 1' });
  const second = tokens.getByRole('button', { name: 'Remove Site 2' });
  const last = tokens.getByRole('button', {
    name: 'Remove NorthRidgeEnvironmentalMonitoringStation',
  });

  await expect(last).toBeVisible();
  const fit = await frame.evaluate((element) => {
    const frameBox = element.getBoundingClientRect();
    const triggerBox = element.querySelector('[role="combobox"]')!.getBoundingClientRect();
    const items = [...element.querySelectorAll('.hielo-token')];
    const boxes = items.map((item) => item.getBoundingClientRect());
    return {
      rows: new Set(boxes.map((box) => box.top)).size,
      contained: boxes.every(
        (box) =>
          box.left >= frameBox.left &&
          box.right <= frameBox.right &&
          box.top >= triggerBox.bottom &&
          box.bottom <= frameBox.bottom,
      ),
    };
  });
  expect(fit.rows).toBeGreaterThan(1);
  expect(fit.contained).toBe(true);

  await control.press('ArrowDown');
  const popup = page.getByRole('listbox', { name, exact: true }).locator('..');
  await expect(popup).toBeVisible();
  await expect
    .poll(async () => {
      const [field, panel] = await Promise.all([frame.boundingBox(), popup.boundingBox()]);
      return (
        field !== null &&
        panel !== null &&
        (panel.y >= field.y + field.height - 1 || panel.y + panel.height <= field.y + 1)
      );
    })
    .toBe(true);
  await control.press('Escape');

  await pressTab(page);
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(second).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(last).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(control).toBeFocused();
  await expect(control).toHaveAttribute('aria-expanded', 'false');
  await expect(tokens).toHaveCount(0);
});

test('finite Multiselect adds only eligible matches and clears the whole choice', async ({
  page,
}) => {
  const scope = await open(page);
  const control = scope.getByRole('combobox', { name: 'Sensor catalog', exact: true });
  const form = control.locator('xpath=ancestor::form');
  const changes = form.getByTestId('bulk-sensor-changes');
  const values = () =>
    form.evaluate((node) => new FormData(node as HTMLFormElement).getAll('sensors'));
  await control.fill('ridge');
  const list = form.getByRole('listbox', { name: 'Sensor catalog', exact: true });
  const popup = list.locator('..');
  const all = popup.getByRole('button', { name: 'Select all matching options' });
  const clear = popup.getByRole('button', { name: 'Clear selection' });
  await expect(popup.getByRole('heading', { name: 'Field sensors' })).toBeVisible();
  await expect(list.getByRole('button')).toHaveCount(0);
  await pressTab(page);
  await expect(all).toBeFocused();
  await all.press('Enter');
  await expect(changes).toHaveText('1');
  expect(await values()).toEqual(['pocket-3', 'ridge-5-us', 'ridge-5-eu']);
  await expect(form.getByRole('button', { name: 'Remove Ridge 5 (US)' })).toBeVisible();
  await expect(all).toBeDisabled();
  await expect(all).toBeFocused();
  await page.keyboard.press('Space');
  await expect(changes).toHaveText('1');
  await pressTab(page);
  await expect(clear).toBeFocused();
  await clear.press('Enter');
  await expect(changes).toHaveText('2');
  expect(await values()).toEqual([]);
  await clear.press('Escape');
  await expect(control).toBeFocused();
  await expect(control).toHaveAttribute('aria-expanded', 'false');
  await form.evaluate((node) => (node as HTMLFormElement).reset());
  await expect.poll(values).toEqual(['pocket-3', 'ridge-5-us']);
  await expect(changes).toHaveText('2');

  await scope.getByRole('combobox', { name: 'Tags', exact: true }).press('ArrowDown');
  await expect(scope.getByRole('listbox', { name: 'Tags', exact: true })).toBeVisible();
  await expect(scope.getByRole('button', { name: /Select all .*options/ })).toHaveCount(0);
});

test('Autosuggest can enter an authored heading action by Tab and reopen after Escape', async ({
  page,
}) => {
  const scope = await open(page);
  const input = scope.getByRole('combobox', { name: 'Assignee', exact: true });
  await input.fill('kim');
  const popup = scope.getByRole('listbox', { name: 'Assignee', exact: true }).locator('..');
  const action = popup.getByRole('button', { name: 'Refresh team directory', exact: true });
  await expect(popup.getByRole('heading', { name: 'Team', exact: true })).toBeVisible();
  await pressTab(page);
  await expect(action).toBeFocused();
  await action.press('Enter');
  await expect(popup.getByRole('option', { name: 'Kim Ito', exact: true })).toBeVisible();
  await expect(input).toHaveValue('kim');
  await pressTab(page, { shift: true });
  await expect(input).toBeFocused();
  await pressTab(page);
  await action.press('Escape');
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await input.press('ArrowDown');
  await pressTab(page);
  await expect(action).toBeFocused();
});

test('loading more keeps the accepted options active and selectable', async ({ page }) => {
  const scope = await open(page);
  await scope.getByRole('button', { name: 'Load more after next tag choice' }).click();
  const tags = scope.getByRole('combobox', { name: 'Tags' });
  const list = page.getByRole('listbox', { name: 'Tags' });
  await tags.press('ArrowDown');
  await expect.poll(() => active(tags)).toBe('env:prod');
  await tags.press('ArrowDown');
  await expect.poll(() => active(tags)).toBe('env:staging');
  const activeId = await tags.getAttribute('aria-activedescendant');
  expect(activeId).toBeTruthy();
  await tags.press('Enter');
  const status = list.locator('..').getByRole('status');
  await expect(status).toBeVisible();
  await expect(status).toHaveText('Loading more options');
  await expect(list.getByRole('option')).toHaveCount(5);
  await expect(tags).toBeFocused();
  await expect(tags).toHaveAttribute('aria-activedescendant', activeId!);
  await expect(list).not.toHaveAttribute('aria-busy', 'true');
  await tags.press('ArrowDown');
  await expect.poll(() => active(tags)).toBe('team:storage');
  await tags.press('Enter');
  await expect(list.getByRole('option', { selected: true })).toHaveCount(3);
  expect(await submitted(scope)).toContain(
    'tags=env%3Aprod&tags=env%3Astaging&tags=team%3Astorage',
  );
  await scope.getByRole('button', { name: 'Complete tag continuation' }).click();
  await tags.press('ArrowDown');
  await expect(list.getByRole('option', { name: 'team:network' })).toBeVisible();
  await expect(list.locator('..').getByRole('status')).toBeEmpty();
  await expect(tags).toBeFocused();
});

/** Opens Sensor model in a short viewport, where its list outgrows the panel's room. */
async function openShort(page: Page): Promise<{ select: Locator; list: Locator; panel: Locator }> {
  await page.setViewportSize({ width: 900, height: 360 });
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  await select.scrollIntoViewIfNeeded();
  await select.focus();
  await select.press('ArrowDown');
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  const list = page.getByRole('listbox', { name: 'Sensor model' });
  return { select, list, panel: list.locator('..') };
}

/** How far each edge of `inner` lies inside `outer` (negative: outside). */
async function inside(outer: Locator, inner: Locator): Promise<{ top: number; bottom: number }> {
  const [a, b] = [await outer.boundingBox(), await inner.boundingBox()];
  return { top: b!.y - a!.y, bottom: a!.y + a!.height - (b!.y + b!.height) };
}

/** Gives the listbox a windowed listbox's own styling, a scroll region taller than the panel's
 * room, and waits until the panel has fitted it. */
async function scrollItself(list: Locator, panel: Locator): Promise<void> {
  await list.evaluate((element) => {
    element.style.overflowY = 'auto';
    element.style.height = '40rem';
  });
  await expect
    .poll(() => panel.evaluate((element) => element.scrollHeight - element.clientHeight), {
      message: 'the panel overflowed around a self-scrolling list',
    })
    .toBeLessThanOrEqual(1);
}

test('a long list scrolls the panel to keep the active option in view', async ({ page }) => {
  const { select, list, panel } = await openShort(page);
  await expect
    .poll(() => panel.evaluate((element) => element.scrollHeight > element.clientHeight))
    .toBe(true);
  await select.press('End');
  await expect.poll(() => active(select)).toBe('Beacon 5 8 × Pt100, 20 Hz');
  await expect
    .poll(() => panel.evaluate((element) => element.scrollTop), {
      message: 'End left the panel scrolled away from the last option',
    })
    .toBeGreaterThan(0);
  const last = list.getByRole('option').last();
  await expect.poll(async () => (await inside(panel, last)).bottom).toBeGreaterThanOrEqual(-1);
  await select.press('Home');
  const first = list.getByRole('option').first();
  await expect.poll(async () => (await inside(panel, first)).top).toBeGreaterThanOrEqual(-1);
});

test('an option taller than the panel is revealed from its start', async ({ page }) => {
  const { select, list, panel } = await openShort(page);
  const last = list.getByRole('option').last();
  await last.evaluate((element) => (element.style.minHeight = '40rem'));
  await select.press('End');
  await expect.poll(() => active(select)).toBe('Beacon 5 8 × Pt100, 20 Hz');
  // Its start sits at the scrollport's top edge, inside the panel's 1px border.
  await expect
    .poll(async () => Math.abs((await inside(panel, last)).top - 1), {
      message: 'the tall option was not shown from its top',
    })
    .toBeLessThan(1.5);
  await expect(select).toBeFocused();
});

test('a plain list with visible overflow still reveals the option, not the list', async ({
  page,
}) => {
  const { select, list, panel } = await openShort(page);
  // Content overflowing a list that does not scroll, as a custom option label can.
  const last = list.getByRole('option').last();
  await last.evaluate((element) => (element.style.marginBottom = '-20px'));
  expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await select.press('End');
  await expect.poll(() => active(select)).toBe('Beacon 5 8 × Pt100, 20 Hz');
  await expect
    .poll(async () => (await inside(panel, last)).bottom, {
      message: 'End left the last option clipped below a plain list',
    })
    .toBeGreaterThanOrEqual(-1);
});

test('a listbox that scrolls itself is fitted to the panel and keeps its own scrolling', async ({
  page,
}) => {
  const { select, list, panel } = await openShort(page);
  await scrollItself(list, panel);
  expect((await inside(panel, list)).bottom).toBeGreaterThanOrEqual(-1);
  const footer = panel.getByText('Models vary by region.', { exact: true });
  expect((await inside(panel, footer)).bottom).toBeGreaterThanOrEqual(-1);
  expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);
  await select.press('End');
  await expect.poll(() => active(select)).toBe('Beacon 5 8 × Pt100, 20 Hz');
  // The listbox's owner reveals its options; the panel leaves the inner region where it was.
  expect(
    await list.evaluate((element) => element.scrollTop),
    'the panel scrolled the listbox its owner reveals',
  ).toBe(0);
  expect(await panel.evaluate((element) => element.scrollTop)).toBe(0);
});

/** Whether the element lies wholly inside the scrolling list's visible box (sub-pixel slack). */
async function inList(list: Locator, element: Locator): Promise<boolean> {
  const [outer, inner] = await Promise.all([list.boundingBox(), element.boundingBox()]);
  return (
    outer !== null &&
    inner !== null &&
    inner.y >= outer.y - 1 &&
    inner.y + inner.height <= outer.y + outer.height + 1
  );
}

/** Waits out the frames in which a revealed option is kept in view while rows are measured. */
function settled(page: Page): Promise<void> {
  return page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let frames = 0;
        const next = () => (++frames >= 10 ? resolve() : requestAnimationFrame(next));
        requestAnimationFrame(next);
      }),
  );
}

/** The build-agent list scrolled to its middle, once the middle rows are rendered. */
async function scrollAgentsToMiddle(agents: Locator): Promise<void> {
  await agents.evaluate((element) => (element.scrollTop = element.scrollHeight / 2));
  await expect(agents.locator('[data-value="agent-500"]')).toHaveCount(1);
}

test('a virtualized OptionList measures its first-rendered rows before the first scroll', async ({
  page,
}) => {
  const agents = (await open(page)).getByRole('listbox', { name: 'Build agent' });
  await expect(agents.locator('[data-index="12"]')).toBeAttached();
  // Scrolls, with no other interaction, to the thirteenth row (headings and options of
  // differing heights), past the default overscan of eight, and reports how many
  // first-rendered rows it dropped and how far those still shown moved.
  const moved = await agents.evaluate(async (element) => {
    const places = () => {
      const origin = element.getBoundingClientRect().top - element.scrollTop;
      return new Map(
        [...element.querySelectorAll<HTMLElement>('[data-index]')].map((row) => [
          Number(row.dataset['index']),
          row.getBoundingClientRect().top - origin,
        ]),
      );
    };
    const before = places();
    element.scrollTop = before.get(12)!;
    for (let frame = 0; frame < 3; frame += 1) {
      await new Promise(requestAnimationFrame);
    }
    const after = places();
    const shared = [...after].filter(([index]) => before.has(index));
    return {
      scrolled: element.scrollTop > 0,
      dropped: [...before.keys()].filter((index) => !after.has(index)).length,
      shared: shared.length,
      drift: Math.round(
        Math.max(...shared.map(([index, top]) => Math.abs(top - before.get(index)!))),
      ),
    };
  });
  expect(moved.scrolled, 'The list must scroll').toBe(true);
  expect(moved.dropped, 'The scroll must leave some first rows unrendered').toBeGreaterThan(0);
  expect(moved.shared, 'Some first-rendered rows must stay rendered').toBeGreaterThan(0);
  expect(
    moved.drift,
    'Rows rendered first must keep their measured place after the first scroll',
  ).toBe(0);
});

test('a virtualized OptionList reaches far options by typeahead, arrows and End', async ({
  page,
}) => {
  const scope = await open(page);
  const agents = scope.getByRole('listbox', { name: 'Build agent' });
  const rendered = agents.locator('[role="option"]');
  const chosen = scope.getByTestId('choice-agent');
  await agents.focus();
  await expect.poll(() => active(agents)).toBe('Linux agent 1');
  // Typeahead finds an option that is not rendered, in its own group, and shows it.
  await page.keyboard.press('a');
  await expect.poll(() => active(agents)).toBe('ARM agent 1');
  const arm = agents.getByRole('group', { name: 'ARM pool' }).locator('[data-value="agent-751"]');
  await expect(arm).toHaveAttribute('aria-posinset', '1');
  await expect(arm).toHaveAttribute('aria-setsize', '250');
  await expect.poll(() => inList(agents, arm)).toBe(true);
  // Up crosses into the previous group, onto a retired option that shows its reason.
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => active(agents)).toBe('Windows agent 250 Retired');
  const retired = agents
    .getByRole('group', { name: 'Windows pool' })
    .locator('[data-value="agent-750"]');
  await expect(retired).toHaveAttribute('aria-posinset', '250');
  await expect(retired).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Space');
  await expect(chosen).toHaveText('');
  await page.keyboard.press('End');
  await expect.poll(() => active(agents)).toBe('ARM agent 250');
  const last = agents.locator('[data-value="agent-1000"]');
  await expect.poll(() => inList(agents, last)).toBe(true);
  // Scrolled away, End on the option already active brings it back.
  await settled(page);
  await agents.evaluate((element) => (element.scrollTop = 0));
  await expect.poll(() => inList(agents, last)).toBe(false);
  await page.keyboard.press('End');
  await expect.poll(() => inList(agents, last)).toBe(true);
  await page.keyboard.press('Space');
  await expect(chosen).toHaveText('agent-1000');
  expect(await rendered.count()).toBeLessThan(100);
  await page.keyboard.press('Home');
  await expect.poll(() => active(agents)).toBe('Linux agent 1');
  await expect.poll(() => inList(agents, agents.locator('[data-value="agent-1"]'))).toBe(true);
});

/**
 * Records, after every handler has run, whether each Page Up or Page Down was claimed (its
 * default prevented) and how far the page itself had scrolled.
 */
async function pageKeys(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const log: string[] = [];
    (window as unknown as { pageKeyLog: string[] }).pageKeyLog = log;
    window.addEventListener('keydown', (event) => {
      if (event.key === 'PageUp' || event.key === 'PageDown') {
        log.push(`${event.key} ${event.defaultPrevented ? 'claimed' : 'left'}`);
      }
    });
  });
  return () => page.evaluate(() => (window as unknown as { pageKeyLog: string[] }).pageKeyLog);
}

async function downOneViewport(list: Locator, from: string, height: number) {
  return list.evaluate(
    (element, { from, height }) => {
      const options = [...element.querySelectorAll<HTMLElement>('[role="option"]')];
      const current = options.findIndex((option) => option.dataset['value'] === from);
      if (current < 0) throw new Error(`Active fixture option ${from} is absent`);
      const top = options[current]!.getBoundingClientRect().top;
      const next = options
        .slice(current + 1)
        .find((option) => option.getBoundingClientRect().top - top >= height);
      if (!next) throw new Error(`Fixture lacks a rendered option one viewport below ${from}`);
      return { id: next.id, value: next.dataset['value']! };
    },
    { from, height },
  );
}

test('Page keys use the virtual OptionList viewport and reach a disabled option across a heading', async ({
  page,
}) => {
  const scope = await open(page);
  const agents = scope.getByRole('listbox', { name: 'Build agent' });
  const chosen = scope.getByTestId('choice-agent');
  const agent = (value: string) => agents.locator(`[data-value="${value}"]`);
  await agents.focus();
  await expect.poll(() => active(agents)).toBe('Linux agent 1');
  const keys = await pageKeys(page);
  await page.keyboard.press('PageUp');
  await expect.poll(() => active(agents)).toBe('Linux agent 1');

  // Hold the same starting option while changing both its height and the viewport height.
  await agent('agent-1').evaluate((element) => (element.style.minHeight = '88px'));
  const landings: string[] = [];
  for (const height of [160, 256]) {
    await page.keyboard.press('Home');
    await agents.evaluate((element, height) => (element.style.blockSize = `${height}px`), height);
    await settled(page);
    const visible = await agents.evaluate((element) => element.clientHeight);
    const next = await downOneViewport(agents, 'agent-1', visible);
    const target = agent(next.value);
    await expect.poll(() => inList(agents, target)).toBe(false);
    const pageY = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('PageDown');
    await expect(agents).toHaveAttribute('aria-activedescendant', next.id);
    await expect.poll(() => inList(agents, target)).toBe(true);
    expect(await page.evaluate(() => window.scrollY)).toBe(pageY);
    landings.push(next.value);
  }
  expect(landings[0]).not.toBe(landings[1]);

  await page.keyboard.press('End');
  await page.keyboard.press('PageDown');
  await expect.poll(() => active(agents)).toBe('ARM agent 250');
  await page.keyboard.press('a');
  await expect.poll(() => active(agents)).toBe('ARM agent 1');
  await settled(page);
  const retired = agent('agent-750');
  const arm = agent('agent-751');
  const [previous, current] = await Promise.all([retired.boundingBox(), arm.boundingBox()]);
  expect(previous).not.toBeNull();
  expect(current).not.toBeNull();
  // A viewport taller than the retired row alone, but shorter than that row plus ARM's heading.
  const withHeading = current!.y - previous!.y;
  const between = Math.floor((previous!.height + withHeading) / 2);
  expect(between).toBeGreaterThan(previous!.height);
  expect(between).toBeLessThan(withHeading);
  await agents.evaluate((element, height) => (element.style.blockSize = `${height}px`), between);
  await settled(page);
  await agents.evaluate((element) => (element.scrollTop = 0));
  await expect(retired).toHaveCount(0);
  await expect.poll(() => active(agents)).toBe('ARM agent 1');
  await page.keyboard.press('PageUp');
  await expect.poll(() => active(agents)).toBe('Windows agent 250 Retired');
  await expect(retired).toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => inList(agents, retired)).toBe(true);
  await page.keyboard.press('Space');
  await expect(chosen).toHaveText('');
  expect(await agents.locator('[role="option"]').count()).toBeLessThan(100);
  expect(await keys()).toEqual([
    'PageUp claimed',
    'PageDown claimed',
    'PageDown claimed',
    'PageDown claimed',
    'PageUp claimed',
  ]);
});

test('Page Down and Page Up in an open Select stop at the last and first options', async ({
  page,
}) => {
  const scope = await open(page);
  const select = scope.getByRole('combobox', { name: 'Sensor model' });
  await select.focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(select)).toBe('Pocket 3 2 × Pt100, 1 Hz');
  const keys = await pageKeys(page);
  const pageY = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('PageUp');
  await expect.poll(() => active(select)).toBe('Pocket 3 2 × Pt100, 1 Hz');
  await page.keyboard.press('End');
  await page.keyboard.press('PageDown');
  await expect.poll(() => active(select)).toBe('Beacon 5 8 × Pt100, 20 Hz');
  await expect(select).toHaveAttribute('aria-expanded', 'true');
  expect(await keys()).toEqual(['PageUp claimed', 'PageDown claimed']);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageY);
});

interface Routes {
  /** scrollIntoView calls, by the option value (or id) they were made on. */
  intoView: Record<string, number>;
  /** Direct writes to the panel's scrollTop, the dropdown's own reveal. */
  panelWrites: number;
}

/** Counts, at their source, the two routes that reveal an active option: scrollIntoView on an
 * option, and writes to the panel's scrollTop. */
async function countRoutes(panel: Locator): Promise<() => Promise<Routes>> {
  await panel.evaluate((element) => {
    const routes: Routes = { intoView: {}, panelWrites: 0 };
    (window as unknown as { revealRoutes: Routes }).revealRoutes = routes;
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element, ...args) {
      const key = this.getAttribute('data-value') ?? this.id;
      routes.intoView[key] = (routes.intoView[key] ?? 0) + 1;
      return original.apply(this, args);
    } as typeof original;
    const scrollTop = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop')!;
    Object.defineProperty(element, 'scrollTop', {
      configurable: true,
      get(this: Element) {
        return scrollTop.get!.call(this);
      },
      set(this: Element, value: number) {
        routes.panelWrites += 1;
        scrollTop.set!.call(this, value);
      },
    });
  });
  return () =>
    panel.evaluate(() =>
      structuredClone((window as unknown as { revealRoutes: Routes }).revealRoutes),
    );
}

test('Page Down and Page Up page an overflowing Multiselect popup and reveal a clipped option', async ({
  page,
}) => {
  const scope = await open(page);
  const sites = scope.getByRole('combobox', { name: 'Sampling sites', exact: true });
  const listbox = page.getByRole('listbox', { name: 'Sampling sites', exact: true });
  const panel = page.locator('.hielo-dropdown', { has: listbox });
  const site = (n: number) => listbox.locator(`[data-value="site-${n}"]`);
  await sites.focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(sites)).toBe('Site 1');
  const keys = await pageKeys(page);
  const routes = await countRoutes(panel);
  await panel.evaluate((element) => (element.style.maxHeight = '180px'));
  await settled(page);
  const height = await panel.evaluate((element) => element.clientHeight);
  const first = await downOneViewport(listbox, 'site-1', height);
  await page.keyboard.press('PageDown');
  await expect(sites).toHaveAttribute('aria-activedescendant', first.id);
  expect(await keys(), 'a Picker page key also reached the browser').toEqual(['PageDown claimed']);
  await settled(page);
  const second = await downOneViewport(listbox, first.value, height);
  const target = listbox.locator(`[data-value="${second.value}"]`);
  // A changed target clipped below the panel is revealed once by the dropdown.
  await expect.poll(() => inList(panel, target)).toBe(false);
  let before = await routes();
  await page.keyboard.press('PageDown');
  await expect(sites).toHaveAttribute('aria-activedescendant', second.id);
  await settled(page);
  let after = await routes();
  expect(
    (after.intoView[second.value] ?? 0) - (before.intoView[second.value] ?? 0),
    "a move to a new site was also revealed by the listbox's scrollIntoView",
  ).toBe(0);
  expect(
    after.panelWrites - before.panelWrites,
    'the dropdown did not reveal the new site once',
  ).toBe(1);
  await expect.poll(() => inList(panel, target)).toBe(true);
  // A clamped Page Down must reveal the same option through the listbox alone.
  await page.keyboard.press('End');
  await expect.poll(() => active(sites)).toBe('Site 30');
  await settled(page);
  await panel.evaluate((element) => (element.scrollTop = 0));
  await expect.poll(() => inList(panel, site(30))).toBe(false);
  const pageY = await page.evaluate(() => window.scrollY);
  before = await routes();
  await page.keyboard.press('PageDown');
  await expect
    .poll(() => inList(panel, site(30)), {
      message: 'the clamped Page Down left the last site hidden',
    })
    .toBe(true);
  await settled(page);
  after = await routes();
  expect(
    (after.intoView['site-30'] ?? 0) - (before.intoView['site-30'] ?? 0),
    'the clamped Page Down revealed the site more than once',
  ).toBe(1);
  expect(
    after.panelWrites - before.panelWrites,
    'the clamped Page Down also scrolled the panel',
  ).toBe(0);
  await expect.poll(() => active(sites)).toBe('Site 30');
  // Likewise the first site on a Page Up that stays.
  await page.keyboard.press('Home');
  await expect.poll(() => active(sites)).toBe('Site 1');
  await settled(page);
  await panel.evaluate((element) => (element.scrollTop = element.scrollHeight));
  await expect.poll(() => inList(panel, site(1))).toBe(false);
  before = await routes();
  await page.keyboard.press('PageUp');
  await expect
    .poll(() => inList(panel, site(1)), {
      message: 'the clamped Page Up left the first site hidden',
    })
    .toBe(true);
  await settled(page);
  after = await routes();
  expect((after.intoView['site-1'] ?? 0) - (before.intoView['site-1'] ?? 0)).toBe(1);
  await expect(sites).toHaveAttribute('aria-expanded', 'true');
  expect(await keys()).toEqual([
    'PageDown claimed',
    'PageDown claimed',
    'PageDown claimed',
    'PageUp claimed',
  ]);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageY);

  await page.keyboard.press('Escape');
  const windowed = scope.getByRole('combobox', { name: 'Windowed sampling sites', exact: true });
  const windowedList = page.getByRole('listbox', { name: 'Windowed sampling sites', exact: true });
  const far = windowedList.getByRole('option', { name: 'Site 30', exact: true });
  await windowed.focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => active(windowed)).toBe('Site 1');
  await expect(far).toHaveCount(0);
  await page.keyboard.press('End');
  await expect.poll(() => active(windowed)).toBe('Site 30');
  await expect.poll(() => inList(windowedList, far)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(far).toHaveAttribute('aria-selected', 'true');
});

test('a filtering Multiselect and Autosuggest leave Page Down and Page Up to the text field', async ({
  page,
}) => {
  const scope = await open(page);
  const tags = scope.getByRole('combobox', { name: 'Tags' });
  const keys = await pageKeys(page);
  await tags.focus();
  await page.keyboard.type('team');
  await expect(page.getByRole('listbox', { name: 'Tags' }).getByRole('option')).toHaveCount(2);
  await page.keyboard.press('ArrowDown');
  const tag = await active(tags);
  for (const key of ['PageDown', 'PageUp']) {
    await page.keyboard.press(key);
    await expect
      .poll(() => active(tags), { message: 'the Tags field lost a page key to its list' })
      .toBe(tag);
  }
  await expect(tags).toHaveValue('team');
  const region = scope.getByRole('combobox', { name: 'Region', exact: true });
  await region.fill('europe');
  await expect(page.getByRole('listbox', { name: 'Region' }).getByRole('option')).toHaveCount(2);
  await page.keyboard.press('ArrowDown');
  const place = await active(region);
  for (const key of ['PageDown', 'PageUp']) {
    await page.keyboard.press(key);
    await expect
      .poll(() => active(region), { message: 'the Region field lost a page key to its list' })
      .toBe(place);
  }
  await expect(region).toHaveValue('europe');
  expect(await keys(), 'a list claimed a page key from its text field').toEqual([
    'PageDown left',
    'PageUp left',
    'PageDown left',
    'PageUp left',
  ]);
});

test('a virtualized OptionList keeps its active option rendered while scrolled away', async ({
  page,
}) => {
  const scope = await open(page);
  const agents = scope.getByRole('listbox', { name: 'Build agent' });
  await agents.focus();
  await expect.poll(() => active(agents)).toBe('Linux agent 1');
  // Focusing reveals the active option over the next frames; scroll only after that settles.
  await settled(page);
  await scrollAgentsToMiddle(agents);
  // Its neighbours have left the window; the active option stays, named and owned.
  await expect(agents.locator('[data-value="agent-2"]')).toHaveCount(0);
  await expect(agents).toBeFocused();
  await expect.poll(() => active(agents)).toBe('Linux agent 1');
  await expect(
    agents.getByRole('group', { name: 'Linux pool' }).locator('[data-value="agent-1"]'),
  ).toHaveCount(1);
  await expect(agents.locator('[data-value="agent-1"]')).toHaveId(
    (await agents.getAttribute('aria-activedescendant')) ?? '',
  );
  expect(await agents.locator('[role="option"]').count()).toBeLessThan(100);
});

test('a virtualized OptionList chooses an option scrolled into view by pointer', async ({
  page,
}) => {
  const scope = await open(page);
  const agents = scope.getByRole('listbox', { name: 'Build agent' });
  await scrollAgentsToMiddle(agents);
  const middle = agents.locator('[data-value="agent-500"]');
  await middle.click();
  await expect(scope.getByTestId('choice-agent')).toHaveText('agent-500');
  await expect(agents).toBeFocused();
  await expect(middle).toHaveAttribute('aria-selected', 'true');
  await expect(middle).toHaveAttribute('aria-posinset', '250');
});

test('a pointer choice in a virtualized OptionList stays in view over the chosen option', async ({
  page,
}) => {
  const scope = await open(page);
  const agents = scope.getByRole('listbox', { name: 'Build agent' });
  await agents.focus();
  await page.keyboard.press('Space');
  await expect(scope.getByTestId('choice-agent')).toHaveText('agent-1');
  await agents.evaluate((element) => (element as HTMLElement).blur());
  await settled(page);
  // The chosen option just above the view, still rendered; then a click near the bottom, whose
  // focus would make the chosen option active and reveal it.
  const target = await agents.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const first = element.querySelector('[data-value="agent-1"]')!.getBoundingClientRect();
    element.scrollTop += first.bottom - box.top + 1;
    const visible = [...element.querySelectorAll<HTMLElement>('[role="option"]')].filter(
      (option) => option.getBoundingClientRect().bottom <= box.bottom,
    );
    return visible.at(-1)!.dataset.value!;
  });
  await settled(page);
  const option = agents.locator(`[data-value="${target}"]`);
  await option.click();
  await expect(scope.getByTestId('choice-agent')).toHaveText(target);
  await settled(page);
  expect(await inList(agents, option)).toBe(true);
});

test('a virtualized OptionList reveals the retained active option after an inventory reorder', async ({
  page,
}) => {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const scope = await open(page);
  const agents = scope.getByRole('listbox', { name: 'Build agent' });
  const second = agents.locator('[data-value="agent-2"]');

  await scope.getByRole('button', { name: 'Refresh agent directory', exact: true }).click();
  await agents.focus();
  // Build the typeahead index before the refresh moves the Linux group to the end.
  await page.keyboard.press('l');
  await page.clock.runFor(200);
  await expect.poll(() => active(agents)).toBe('Linux agent 2');
  await expect.poll(() => inList(agents, second)).toBe(true);
  const before = await second.getAttribute('id');

  // Keep the inventory stable through setup, then let the refresh and row measurement
  // run on real browser frames.
  await page.clock.resume();
  await expect(second).not.toHaveAttribute('id', before!);
  await expect(agents).toBeFocused();
  await expect.poll(() => active(agents)).toBe('Linux agent 2');
  await expect
    .poll(() => inList(agents, second), { message: 'The reordered active agent was clipped' })
    .toBe(true);
  await page.keyboard.press('m');
  await expect
    .poll(() => active(agents), { message: 'Typeahead used the refreshed group positions' })
    .toBe('macOS agent 1');
});

test('a virtualized OptionList shows its chosen option when entries load after focus', async ({
  page,
}) => {
  const scope = await open(page);
  const agents = scope.getByRole('listbox', { name: 'Build agent' });
  await agents.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Space');
  await expect(scope.getByTestId('choice-agent')).toHaveText('agent-1000');
  await scope.getByRole('button', { name: 'Reload agents' }).click();
  await expect(agents.locator('[role="option"]')).toHaveCount(0);
  await agents.focus();
  await expect.poll(() => active(agents)).toBe('ARM agent 250');
  await expect.poll(() => inList(agents, agents.locator('[data-value="agent-1000"]'))).toBe(true);
});
