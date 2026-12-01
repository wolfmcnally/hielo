import { expect, test, type Page } from '@playwright/test';

import { addFilter, axeViolations, chooseAppearance, COMBINATIONS, pressTab } from './fixtures';

// ItemCard and Cards in a real browser: the toolbar parts drive the application's controller,
// with one settled announcement per change; selection by keyboard honours a locked card;
// preferences shape the cards and report the size the query accepted; a failed page keeps the
// old cards disabled with Retry; and the page passes axe in every theme and density.

const cards = (page: Page) => page.getByRole('list', { name: 'Objects' });
const titles = (page: Page) => cards(page).getByRole('heading', { level: 3 }).allTextContents();
const card = (page: Page, at: number) => cards(page).getByRole('listitem').nth(at);
const select = (page: Page, at: number) => card(page, at).getByRole('checkbox');

async function openCards(page: Page, path = '/#/cards') {
  await page.goto(path);
  await expect(cards(page).getByRole('listitem')).toHaveCount(6);
}

// Every polite region inside the cards, the filter's own included.
async function recordPolite(page: Page) {
  await page.evaluate(() => {
    const log: string[] = [];
    (window as unknown as { politeLog: string[] }).politeLog = log;
    for (const region of document.querySelectorAll('.hielo-cards [aria-live="polite"]')) {
      new MutationObserver(() => {
        if (region.textContent!.trim() !== '') {
          log.push(region.textContent!.trim());
        }
      }).observe(region, { childList: true, characterData: true, subtree: true });
    }
  });
}
const polite = (page: Page) =>
  page.evaluate(() => (window as unknown as { politeLog: string[] }).politeLog);

test('custom result announcements use known counts and accepted page details once', async ({
  page,
}) => {
  await openCards(page, '/?custom-results#/cards');
  const footer = page.locator('.hielo-cards__footer');
  const pager = page.getByRole('navigation', { name: 'Objects pages' });
  await expect(footer.getByText('120 resources', { exact: true })).toBeVisible();
  await expect(footer.locator('[aria-live="polite"]')).toHaveCount(0);
  await recordPolite(page);
  await addFilter(page, 'Type = csv');
  await expect
    .poll(() => polite(page))
    .toEqual(['Filter added: Type is csv. Accepted filter: 24 matches, 6 shown, page 1']);
  await expect(footer.getByText('24 matches', { exact: true })).toBeVisible();
  await pager.getByRole('button', { name: 'Next' }).click();
  await expect
    .poll(() => polite(page))
    .toEqual([
      'Filter added: Type is csv. Accepted filter: 24 matches, 6 shown, page 1',
      'Accepted page: 24 matches, 6 shown, page 2',
    ]);
  await expect(footer.getByText('24 matches', { exact: true })).toBeVisible();
  await page.getByRole('searchbox').fill('no-object-here');
  await expect
    .poll(() => polite(page))
    .toEqual([
      'Filter added: Type is csv. Accepted filter: 24 matches, 6 shown, page 1',
      'Accepted page: 24 matches, 6 shown, page 2',
      'Accepted filter: 0 matches, 0 shown, page 1',
    ]);
  await expect(footer.getByText('0 matches', { exact: true })).toBeVisible();
});

test('custom result announcements skip pending or stale data and keep assertive errors', async ({
  page,
}) => {
  await openCards(page, '/?custom-results&unknown-count#/cards/remote');
  const pager = page.getByRole('navigation', { name: 'Objects pages' });
  await expect(pager).toContainText('Page 1');
  await expect(pager.getByRole('button', { name: 'Page 1', exact: true })).toHaveCount(0);
  await expect(pager.getByText('More pages may be available')).toHaveCount(0);
  await recordPolite(page);
  const search = page.getByRole('searchbox');
  const accepted = page.getByTestId('accepted-card-search');
  const hold = page.getByRole('checkbox', { name: 'Hold requests' });
  await hold.check();
  await search.fill('report');
  await expect(accepted).toHaveText('report');
  await expect(cards(page)).toHaveAttribute('aria-busy', 'true');
  await search.fill('no-object-here');
  await expect(accepted).toHaveText('no-object-here');
  expect(await polite(page)).toEqual([]);
  await page.getByRole('button', { name: 'Release requests' }).click();
  await expect(page.getByRole('heading', { name: 'No matches' })).toBeVisible();
  await expect
    .poll(() => polite(page))
    .toEqual(['Accepted filter: unknown matches, 0 shown, page 1']);

  await hold.uncheck();
  await page.getByRole('checkbox', { name: 'Fail requests' }).check();
  await search.fill('report');
  await expect(page.locator('.hielo-cards [aria-live="assertive"]').last()).toHaveText(
    "Couldn't load. Retry is available.",
  );
  expect(await polite(page)).toEqual(['Accepted filter: unknown matches, 0 shown, page 1']);
});

test('remote Cards skips a queued count when a newer search starts', async ({ page }) => {
  await page.clock.install();
  await openCards(page, '/?custom-results#/cards/remote');
  await page.getByRole('checkbox', { name: 'Hold requests' }).check();
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await recordPolite(page);

  const search = page.getByRole('searchbox');
  const accepted = page.getByTestId('accepted-card-search');
  const release = page.getByRole('button', { name: 'Release requests' });

  await search.fill('report');
  await page.clock.runFor(300);
  await expect(accepted).toHaveText('report');
  await release.click();

  // Both search and source delays are 300 ms. Start B 50 ms after releasing A, so B
  // takes effect midway through A's 100 ms announcement delay.
  await page.clock.runFor(50);
  await search.fill('no-object-here');
  await page.clock.runFor(275);
  await expect(cards(page)).not.toHaveAttribute('aria-busy', 'true');
  const loaded = await titles(page);
  expect(loaded).toHaveLength(6);
  expect(loaded.every((name) => name.startsWith('report'))).toBe(true);
  expect(await polite(page)).toEqual([]);

  await page.clock.runFor(100);
  await expect(accepted).toHaveText('no-object-here');
  await expect(cards(page)).toHaveAttribute('aria-busy', 'true');
  expect(await polite(page), 'the superseded count reached the live region').toEqual([]);

  await release.click();
  await page.clock.runFor(425);
  await expect(page.getByRole('heading', { name: 'No matches' })).toBeVisible();
  expect(await polite(page)).toEqual(['Accepted filter: 0 matches, 0 shown, page 1']);
});

test('open-ended Cards pagination numbers confirmed pages and stops after a short page', async ({
  page,
}) => {
  await openCards(page, '/?custom-results&unknown-count&open-end#/cards/remote');
  await recordPolite(page);
  await page.getByRole('searchbox').fill('report');
  await expect
    .poll(() => polite(page))
    .toContain('Accepted filter: unknown matches, 6 shown, page 1');

  const pager = page.getByRole('navigation', { name: 'Objects pages' });
  const next = pager.getByRole('button', { name: 'Next', exact: true });
  const numbered = pager.getByRole('button', { name: /^Page \d+$/ });
  const continuation = pager.getByText('More pages may be available');
  for (const [number, first, shown] of [
    [2, 'report-037.json', 6],
    [3, 'report-073.log', 6],
    [4, 'report-109.parquet', 2],
  ] as const) {
    await next.focus();
    await page.keyboard.press('Enter');
    await expect(card(page, 0).getByRole('heading', { level: 3 })).toHaveText(first);
    await expect(cards(page)).toBeFocused();
    await expect
      .poll(() => polite(page))
      .toContain(`Accepted page: unknown matches, ${shown} shown, page ${number}`);
    await expect(numbered).toHaveText(Array.from({ length: number }, (_, i) => String(i + 1)));
    await expect(pager.locator('[aria-current="page"]')).toHaveText(String(number));
    await expect(continuation).toHaveCount(number < 4 ? 1 : 0);
  }
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  expect((await polite(page)).filter((message) => message.startsWith('Accepted page:'))).toEqual([
    'Accepted page: unknown matches, 6 shown, page 2',
    'Accepted page: unknown matches, 6 shown, page 3',
    'Accepted page: unknown matches, 2 shown, page 4',
  ]);
});

test('optional row counts respond to the collection width and retain card focus', async ({
  page,
}) => {
  await openCards(page);
  const list = cards(page);
  const originalTitles = await titles(page);
  const columns = () =>
    list.evaluate(
      (element) =>
        new Set([...element.children].map((card) => card.getBoundingClientRect().left)).size,
    );
  const setWidth = (width: number) =>
    list.evaluate((element, width) => (element.style.inlineSize = `${width}px`), width);
  const custom = page.getByRole('checkbox', { name: 'Set cards per row' });
  await expect(list).not.toHaveAttribute('style', /grid-template-columns/);
  await custom.check();
  await select(page, 0).focus();
  for (const [width, expected] of [
    [310, 1],
    [360, 2],
    [500, 3],
    [650, 4],
    [400, 2],
  ] as const) {
    await setWidth(width);
    await expect.poll(columns).toBe(expected);
    await expect(select(page, 0)).toBeFocused();
  }
  expect(await titles(page)).toEqual(originalTitles);
  await page.keyboard.press('Space');
  await expect(select(page, 0)).toBeChecked();
  await custom.uncheck();
  await expect(list).not.toHaveAttribute('style', /grid-template-columns/);
});

test('the cards toolbar scrolls normally by default and sticks within its collection on request', async ({
  page,
}) => {
  await openCards(page);
  const region = page.getByRole('region', { name: 'Objects', exact: true });
  const toolbar = region.locator('.hielo-cards__toolbar');
  const option = page.getByRole('checkbox', { name: 'Sticky cards toolbar' });
  await region.evaluate((section) => {
    Object.assign(section.style, {
      blockSize: '18rem',
      inlineSize: '32rem',
      overflow: 'auto',
      padding: '0',
      border: '0',
    });
    const trailing = document.createElement('div');
    trailing.style.blockSize = '24rem';
    section.append(trailing);
  });
  const scroll = (top: number) => region.evaluate((section, top) => (section.scrollTop = top), top);
  const position = () =>
    toolbar.evaluate((toolbar) => {
      const region = toolbar.closest('section')!.getBoundingClientRect();
      const bounds = toolbar.getBoundingClientRect();
      const collection = toolbar.parentElement!.getBoundingClientRect();
      return { top: bounds.top - region.top, bottom: bounds.bottom, limit: collection.bottom };
    });

  await expect(toolbar).toHaveCSS('position', 'static');
  await scroll(120);
  await expect.poll(async () => (await position()).top).toBeLessThan(0);

  await option.check();
  await scroll(120);
  await expect(toolbar).toHaveCSS('position', 'sticky');
  // Firefox reports the stuck edge with float error (31.99998 for 32), far below its
  // 1/60px layout unit, so a real offset error would still fail.
  await expect.poll(async () => (await position()).top).toBeCloseTo(32, 3);
  await scroll(220);
  await expect.poll(async () => (await position()).top).toBeCloseTo(32, 3);
  const first = select(page, 0);
  const next = card(page, 0).getByRole('link');
  const clearance = async () => (await first.boundingBox())!.y - (await position()).bottom;
  const scrolled = await region.evaluate((section) => section.scrollTop);
  await scroll(scrolled + (await clearance()) + 8);
  expect(await clearance()).toBeLessThan(0);
  await next.evaluate((link: HTMLElement) => link.focus({ preventScroll: true }));
  await pressTab(page, { shift: true });
  await expect(first).toBeFocused();
  await expect.poll(clearance).toBeGreaterThanOrEqual(0);
  await scroll(10_000);
  expect((await position()).top).toBeLessThan(31);
  const { bottom, limit } = await position();
  expect(bottom).toBeLessThanOrEqual(limit);
});

test('the standalone card places its description and footer around its existing content', async ({
  page,
}) => {
  await openCards(page);
  const card = page
    .getByRole('region', { name: 'One item card' })
    .getByRole('article', { name: 'report-001.csv', exact: true });
  await expect(card.getByRole('heading', { name: 'report-001.csv', exact: true })).toBeVisible();
  const description = card.getByText('Daily inventory report');
  const body = card.getByText('Generated from the object inventory.');
  const footer = card.locator('footer');
  await expect(description).toBeVisible();
  await expect(footer).toHaveText('Last modified on 1 November 2026.');
  await expect(footer).toBeVisible();
  const top = async (locator: typeof description) => (await locator.boundingBox())!.y;
  expect(await top(description)).toBeLessThan(await top(body));
  expect(await top(body)).toBeLessThan(await top(footer));
  await expect(card.getByRole('contentinfo')).toHaveCount(0);
  await card.getByRole('checkbox', { name: 'Pin report-001.csv' }).focus();
  await page.keyboard.press('Space');
  await expect(card).toHaveAttribute('data-selected');
});

test('the standalone card keeps artwork named and removes each region inset independently', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await openCards(page);
  const region = page.getByRole('region', { name: 'One item card' });
  const card = region.getByRole('article', { name: 'report-001.csv', exact: true });
  const art = card.getByRole('img', { name: 'Inventory increased on each of the last three days' });
  await expect(art).toBeVisible();

  const layout = () =>
    card.evaluate((root) => {
      const outer = root.getBoundingClientRect();
      const style = getComputedStyle(root);
      const inset = Number.parseFloat(style.paddingLeft);
      const left = outer.left + Number.parseFloat(style.borderLeftWidth);
      const right = outer.right - Number.parseFloat(style.borderRightWidth);
      const of = (selector: string) => {
        const bounds = root.querySelector(selector)!.getBoundingClientRect();
        return {
          start: bounds.left - left,
          end: right - bounds.right,
          top: bounds.top,
          bottom: bounds.bottom,
        };
      };
      return {
        inset,
        artwork: of('.hielo-item-card__media'),
        header: of('.hielo-item-card__head'),
        sections: of('dl'),
        body: of('.note'),
        footer: of('footer'),
      };
    });

  const normal = await layout();
  expect(normal.inset).toBeGreaterThan(0);
  expect(normal.artwork.bottom).toBeLessThan(normal.header.top);
  const expectInset = (box: { start: number; end: number }, inset: number) => {
    expect(box.start).toBeCloseTo(inset, 1);
    expect(box.end).toBeCloseTo(inset, 1);
  };
  expectInset(normal.artwork, normal.inset);

  for (const [label, affected] of [
    ['Header', ['header']],
    ['Content', ['sections', 'body']],
    ['Footer', ['footer']],
  ] as const) {
    const toggle = region.getByRole('checkbox', { name: label, exact: true });
    await toggle.check();
    const actual = await layout();
    for (const part of ['header', 'sections', 'body', 'footer'] as const) {
      expectInset(normal[part], normal.inset);
      expectInset(actual[part], affected.some((name) => name === part) ? 0 : normal.inset);
    }
    expectInset(actual.artwork, normal.inset);
    await toggle.uncheck();
  }

  const pin = card.getByRole('checkbox', { name: 'Pin report-001.csv' });
  await pin.focus();
  await pressTab(page);
  await expect(card.getByRole('button', { name: 'Download' })).toBeFocused();
});

test('the toolbar parts filter, search and page the cards, each announced once', async ({
  page,
}) => {
  // A filter the view announced as well as the filter would be read twice; a page request the
  // view never registered is never announced.
  await openCards(page);
  await recordPolite(page);
  await addFilter(page, 'Type = csv');
  await expect.poll(() => polite(page)).toEqual(['Filter added: Type is csv. 24 matches']);
  expect((await titles(page)).every((name) => name.endsWith('.csv'))).toBe(true);
  const before = await titles(page);
  await page
    .getByRole('navigation', { name: 'Objects pages' })
    .getByRole('button', { name: 'Next' })
    .click();
  await expect
    .poll(() => polite(page))
    .toEqual(['Filter added: Type is csv. 24 matches', 'Page 2']);
  expect(await titles(page)).not.toEqual(before);
  await page.getByRole('searchbox', { name: 'Search Objects' }).fill('report');
  await expect.poll(async () => (await polite(page)).length).toBe(3);
  expect((await polite(page))[2]).toMatch(/^\d+ match(es)?$/);
  expect(
    (await titles(page)).every((name) => name.startsWith('report') && name.endsWith('.csv')),
  ).toBe(true);
});

test('Cards can omit either stock toolbar control and keep keyboard selection', async ({
  page,
}) => {
  const search = page.getByRole('searchbox', { name: 'Search Objects' });
  const preferences = page.getByRole('button', { name: 'Preferences', exact: true });
  for (const [path, hasSearch, hasPreferences] of [
    ['/#/cards', true, true],
    ['/?hide-text-search#/cards', false, true],
    ['/?hide-preferences#/cards', true, false],
    ['/?hide-text-search&hide-preferences#/cards', false, false],
  ] as const) {
    await openCards(page, path);
    if (hasSearch) await expect(search).toBeVisible();
    else await expect(search).toHaveCount(0);
    if (hasPreferences) await expect(preferences).toBeVisible();
    else await expect(preferences).toHaveCount(0);
  }

  const filter = page.getByRole('combobox', { name: 'Filter Objects' });
  const all = page.getByRole('checkbox', { name: 'Select all on this page' });
  await expect(filter).toBeVisible();
  await filter.focus();
  await pressTab(page);
  await expect(all).toBeFocused();
  await page.keyboard.press('Space');
  await expect(all).toBeChecked();
  await expect(all).toBeFocused();
  await expect(select(page, 0)).toBeChecked();
  await expect(select(page, 4)).not.toBeChecked();
  await expect(page.getByRole('navigation', { name: 'Objects pages' })).toBeVisible();
});

test('keyboard range and page selection skip the locked card', async ({ page }) => {
  // The fifth object is under a legal hold: a range or page select that ignored the controller
  // would check it while its control says it cannot be selected.
  await openCards(page);
  await expect(select(page, 4)).toHaveAttribute('aria-disabled', 'true');
  await select(page, 2).focus();
  await page.keyboard.press('Space');
  await select(page, 5).focus();
  await page.keyboard.press('Shift+Space');
  const checked = () =>
    cards(page)
      .getByRole('checkbox')
      .evaluateAll((boxes) => boxes.map((box) => (box as HTMLInputElement).checked));
  // Without Shift the range would be only its two ends; the card between them proves it.
  await expect.poll(checked).toEqual([false, false, true, true, false, true]);
  const all = page.getByRole('checkbox', { name: 'Select all on this page' });
  expect(await all.evaluate((box) => (box as HTMLInputElement).indeterminate)).toBe(true);
  // The summary, not the live region that announces the same words.
  await expect(page.locator('.hielo-cards__summary')).toContainText('3 selected');
  await all.click();
  await expect.poll(checked).toEqual([true, true, true, true, false, true]);
  await expect(all).toBeChecked();
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect.poll(checked).toEqual([false, false, false, false, false, false]);
});

test('card surface selection keeps the native checkbox and authored actions independent', async ({
  page,
}) => {
  await openCards(page);
  await card(page, 0).getByText('Size', { exact: true }).click();
  await expect(select(page, 0)).not.toBeChecked();

  await openCards(page, '/?entire-card-clickable#/cards');
  const names = await titles(page);
  const first = card(page, 0);
  const firstArticle = first.getByRole('article');
  const firstCheckbox = first.getByRole('checkbox', { name: `Select ${names[0]}`, exact: true });
  const locked = card(page, 4);
  const lockedCheckbox = locked.getByRole('checkbox', { name: `Select ${names[4]}`, exact: true });

  await first.getByText('Size', { exact: true }).click();
  await expect(firstCheckbox).toBeChecked();
  await expect(firstArticle).toHaveAttribute('data-selected', '');
  await firstCheckbox.focus();
  await page.keyboard.press('Space');
  await expect(firstCheckbox).not.toBeChecked();
  await expect(firstArticle).not.toHaveAttribute('data-selected');
  await pressTab(page);
  await expect(first.getByRole('link', { name: names[0]!, exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(firstCheckbox).not.toBeChecked();
  await first.getByRole('button', { name: 'Open' }).click();
  await expect(page.getByText(`Opened ${names[0]}`, { exact: true })).toBeVisible();
  await expect(firstCheckbox).not.toBeChecked();
  await firstCheckbox.click();
  await expect(firstCheckbox).toBeChecked();
  await firstCheckbox.click();
  await expect(firstCheckbox).not.toBeChecked();

  await expect(lockedCheckbox).toBeDisabled();
  await expect(lockedCheckbox).toHaveAccessibleDescription('Under a legal hold');
  await locked.getByText('Size', { exact: true }).click();
  await expect(lockedCheckbox).not.toBeChecked();
  await lockedCheckbox.focus();
  await expect(lockedCheckbox).toBeFocused();
  await page.keyboard.press('Space');
  await expect(lockedCheckbox).not.toBeChecked();
  await expect(locked.getByRole('article')).not.toHaveAttribute('data-selected');

  await select(page, 2).focus();
  await page.keyboard.press('Space');
  await card(page, 5)
    .getByText('Size', { exact: true })
    .click({ modifiers: ['Shift'] });
  await expect(select(page, 3)).toBeChecked();
  await expect(lockedCheckbox).not.toBeChecked();
  await expect(select(page, 5)).toBeChecked();
});

test('preferences hide a section and change the page size, reported as accepted', async ({
  page,
}) => {
  // The dialog proposes the size to the query; a report of the old size would undo it on reload.
  await openCards(page);
  await page.getByRole('button', { name: 'Preferences' }).click();
  const prefs = page.getByRole('dialog', { name: 'Preferences' });
  await prefs.getByRole('checkbox', { name: 'Reading state' }).uncheck();
  await prefs.getByRole('radio', { name: '12 resources' }).check();
  await prefs.getByRole('button', { name: 'Confirm' }).click();
  await expect(cards(page).getByRole('listitem')).toHaveCount(12);
  await expect(cards(page).getByText('Reading state')).toHaveCount(0);
  await expect(cards(page).getByText('Size').first()).toBeVisible();
  await expect(page.getByTestId('cards-saved')).toHaveText('12');
});

test('a failed page keeps the old cards disabled with Retry, which recovers', async ({ page }) => {
  // Retained cards with no visible error leave a user facing controls that do nothing.
  await openCards(page, '/#/cards/remote');
  const before = await titles(page);
  await page.getByRole('checkbox', { name: 'Fail requests' }).check();
  await page
    .getByRole('navigation', { name: 'Objects pages' })
    .getByRole('button', { name: 'Next' })
    .click();
  await expect(page.getByText("Couldn't load the latest results.")).toBeVisible();
  expect(await titles(page)).toEqual(before);
  // The earlier page's cards are read-only text: no title link and no actions to act on them.
  await expect(select(page, 0)).toHaveAttribute('aria-disabled', 'true');
  await expect(card(page, 0).getByRole('link')).toHaveCount(0);
  await expect(card(page, 0).getByRole('button', { name: 'Open' })).toHaveCount(0);
  await expect(card(page, 0).getByRole('heading', { level: 3 })).toHaveText(before[0]!);
  await page.getByRole('checkbox', { name: 'Fail requests' }).uncheck();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText("Couldn't load the latest results.")).toHaveCount(0);
  await expect.poll(() => titles(page)).not.toEqual(before);
  await expect(page.getByRole('navigation', { name: 'Objects pages' })).toContainText('2');
  await expect(select(page, 0)).not.toHaveAttribute('aria-disabled', 'true');
  await expect(card(page, 0).getByRole('link')).toHaveCount(1);
  await expect(card(page, 0).getByRole('button', { name: 'Open' })).toHaveCount(1);
});

test('paging by keyboard brings the new cards into view and continues into them', async ({
  page,
}) => {
  // Focus left on the page controls below the new cards would skip them on the next Tab, with
  // the first of them above the viewport.
  await page.setViewportSize({ width: 800, height: 500 });
  await openCards(page);
  const next = page
    .getByRole('navigation', { name: 'Objects pages' })
    .getByRole('button', { name: 'Next' });
  await next.focus();
  await page.keyboard.press('Enter');
  await expect(cards(page)).toBeFocused();
  const top = await cards(page).evaluate((list) => list.getBoundingClientRect().top);
  // WebKit rounds the scroll position to a whole pixel, which can leave a list at a fractional
  // offset less than a pixel above the viewport.
  expect(top).toBeGreaterThan(-1);
  expect(top).toBeLessThan(500);
  const first = (await titles(page))[0]!;
  await pressTab(page);
  await expect(page.getByRole('checkbox', { name: `Select ${first}` })).toBeFocused();
});

test('single selection is one radio group that the arrow keys move through', async ({ page }) => {
  // Radios without a shared name are separate groups: arrows would not move the choice.
  await openCards(page, '/#/cards/single');
  const radio = (at: number) => card(page, at).getByRole('radio');
  await radio(0).focus();
  await page.keyboard.press('Space');
  await expect(radio(0)).toBeChecked();
  await page.keyboard.press('ArrowDown');
  await expect(radio(1)).toBeFocused();
  await expect(radio(1)).toBeChecked();
  await expect(radio(0)).not.toBeChecked();
  // The summary, not the live region that announces the same words.
  await expect(page.locator('.hielo-cards__summary')).toContainText('1 selected');
  await expect(card(page, 1).locator('article')).toHaveAttribute('data-selected', '');
});

test('the clickable surface in single selection retains the native radio group', async ({
  page,
}) => {
  await openCards(page, '/?entire-card-clickable#/cards/single');
  const first = card(page, 0).getByRole('radio', { name: 'Select report-001.csv', exact: true });
  const second = card(page, 1).getByRole('radio');
  await card(page, 0).getByText('Size', { exact: true }).click();
  await expect(first).toBeChecked();
  await card(page, 0).getByText('Size', { exact: true }).click();
  await expect(first).toBeChecked();

  await first.focus();
  await page.keyboard.press('ArrowDown');
  await expect(second).toBeFocused();
  await expect(second).toBeChecked();
  await expect(first).not.toBeChecked();
});

for (const [theme, density] of COMBINATIONS) {
  test.describe(`cards, ${theme} theme, ${density} density`, () => {
    test.beforeEach(async ({ page }) => {
      await openCards(page);
      await chooseAppearance(page, theme, density);
    });

    test('selected cards and the standalone card have no axe-detectable violation', async ({
      page,
    }) => {
      await select(page, 0).check();
      await page.getByRole('checkbox', { name: 'Pin report-001.csv' }).check();
      expect(await axeViolations(page)).toEqual([]);
    });

    test('the open preferences dialog has none', async ({ page }) => {
      await page.getByRole('button', { name: 'Preferences' }).click();
      await expect(page.getByRole('dialog', { name: 'Preferences' })).toBeVisible();
      expect(await axeViolations(page)).toEqual([]);
    });
  });
}
