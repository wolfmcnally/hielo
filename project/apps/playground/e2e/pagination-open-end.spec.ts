import { expect, test, type Page } from '@playwright/test';

const pager = (page: Page, name = 'Open pages') =>
  page.getByRole('navigation', { name, exact: true });
const pagerAnnouncement = (page: Page, name?: string) =>
  pager(page, name)
    .locator('xpath=following-sibling::*[1]')
    .and(page.locator('.hielo-no-select[aria-live="polite"]'));
const numbers = (page: Page, name?: string) => pager(page, name).locator('.hielo-pagination__page');
const more = (page: Page, name?: string) =>
  pager(page, name).getByText('More pages may be available');
const current = (page: Page, name?: string) =>
  pager(page, name).locator('.hielo-pagination__current');
const step = (page: Page, label: 'Previous' | 'Next') =>
  pager(page).getByRole('button', { name: label, exact: true });
const requests = (page: Page) => page.getByRole('list', { name: 'Requests' }).locator('li');
const pages = (...n: number[]) => n.map(String);

test.beforeEach(async ({ page }) => {
  await page.goto('/#/table/open-ended');
  await expect(numbers(page)).toHaveText(pages(1));
});

/** Clicks Next and waits until the requested page is the settled current page. */
async function next(page: Page, to: number) {
  await step(page, 'Next').click();
  await expect(requests(page).last()).toHaveText(`page ${to}: done`);
}

test('the table footer numbers confirmed pages and stops at a short page', async ({ page }) => {
  const footer = pager(page, 'Items pages');
  const nextPage = footer.getByRole('button', { name: 'Next', exact: true });
  const rows = page.getByRole('table', { name: 'Items', exact: true }).getByRole('rowheader');
  await expect(pagerAnnouncement(page, 'Items pages')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Search', exact: true }).fill('1');
  await expect(rows).toHaveText(['item 01', 'item 10', 'item 11', 'item 12', 'item 13']);

  await nextPage.focus();
  await page.keyboard.press('Enter');
  await expect(rows).toHaveText(['item 14', 'item 15', 'item 16', 'item 17', 'item 18']);
  await expect(nextPage).toBeFocused();
  await expect(numbers(page, 'Items pages')).toHaveText(pages(1, 2));
  await expect(footer.locator('[aria-current="page"]')).toHaveText('2');
  await expect(more(page, 'Items pages')).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(rows).toHaveText(['item 19', 'item 21']);
  await expect(numbers(page, 'Items pages')).toHaveText(pages(1, 2, 3));
  await expect(footer.locator('[aria-current="page"]')).toHaveText('3');
  await expect(more(page, 'Items pages')).toHaveCount(0);
  await expect(nextPage).toHaveAttribute('aria-disabled', 'true');
  await expect(nextPage).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(requests(page)).toHaveText([
    'page 1: done',
    'page 1 for "1": done',
    'page 2 for "1": done',
    'page 3 for "1": done',
  ]);
});

test('a standalone pager announces its accepted page once', async ({ page }) => {
  const live = pagerAnnouncement(page);
  await expect(live).toBeEmpty();
  await live.evaluate((region) => {
    const writes: string[] = [];
    new MutationObserver(() => {
      const text = region.textContent?.trim();
      if (text) writes.push(text);
      region.setAttribute('data-writes', JSON.stringify(writes));
    }).observe(region, { childList: true, characterData: true, subtree: true });
  });
  await next(page, 2);
  await expect(live).toHaveText('Page 2');
  await expect(live).toHaveAttribute('data-writes', '["Page 2"]');
  await expect(pagerAnnouncement(page, 'Open pages, compact')).toBeEmpty();
});

test('remote TextFilter waits for IME composition and requests the finished text once', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Uses Chromium to drive native composition events');
  await next(page, 2);
  const log = requests(page);
  const requestTexts = () =>
    log.evaluateAll((entries) =>
      entries.map((entry) => entry.textContent!.trim().replace(/\s+/g, ' ')),
    );
  const beforeSearch = ['page 1: done', 'page 2: done'];
  await expect(log).toHaveText(beforeSearch);

  const input = page.getByRole('searchbox', { name: 'Search Items', exact: true });
  await input.focus();
  await input.evaluate((element) => {
    const trace: string[] = [];
    const record = (event: Event) => {
      trace.push(event instanceof InputEvent ? `${event.type} ${event.isComposing}` : event.type);
      element.dataset.imeTrace = trace.join(', ');
    };
    for (const type of ['compositionstart', 'input', 'compositionend']) {
      element.addEventListener(type, record);
    }
  });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const ime = await page.context().newCDPSession(page);
  await ime.send('Input.imeSetComposition', { text: 'ite', selectionStart: 3, selectionEnd: 3 });
  await expect(input).toHaveValue('ite');
  await expect(input).toHaveAttribute('data-ime-trace', 'compositionstart, input true');
  await page.clock.runFor(350);
  expect
    .soft(await requestTexts(), 'no request while composing past the debounce')
    .toEqual(beforeSearch);

  await ime.send('Input.insertText', { text: 'item 1' });
  await expect(input).toHaveValue('item 1');
  await expect(input).toHaveAttribute(
    'data-ime-trace',
    'compositionstart, input true, input true, compositionend',
  );
  await page.clock.runFor(650);
  const committed = [...beforeSearch, 'page 1 for "item 1": done'];
  expect.soft(await requestTexts(), 'one finished request from the first page').toEqual(committed);

  await input.press('End');
  await ime.send('Input.imeSetComposition', { text: 'x', selectionStart: 1, selectionEnd: 1 });
  await expect(input).toHaveValue('item 1x');
  await ime.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  await expect(input).toHaveValue('item 1');
  await page.clock.runFor(350);
  expect
    .soft(await requestTexts(), 'cancelling composition leaves the query alone')
    .toEqual(committed);

  await input.fill('');
  await page.clock.runFor(350);
  const cleared = [...committed, 'page 1: done'];
  expect.soft(await requestTexts(), 'clear removes the accepted text').toEqual(cleared);

  await input.fill('item');
  await ime.send('Input.imeSetComposition', { text: 'x', selectionStart: 1, selectionEnd: 1 });
  await expect(input).toHaveValue('itemx');
  await page.clock.runFor(350);
  expect.soft(await requestTexts(), 'a pending input waits during composition').toEqual(cleared);
  await ime.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  await expect(input).toHaveValue('item');
  await page.clock.runFor(650);
  const restored = [...cleared, 'page 1 for "item": done'];
  expect
    .soft(await requestTexts(), 'ordinary input applies after cancelling composition')
    .toEqual(restored);

  await ime.send('Input.imeSetComposition', { text: 'x', selectionStart: 1, selectionEnd: 1 });
  await expect(input).toHaveValue('itemx');
  await page
    .getByRole('button', { name: 'Open page 4 of "item"' })
    .evaluate((button: HTMLButtonElement) => button.click());
  await expect(input).toHaveValue('item');
  await ime.send('Input.imeSetComposition', { text: '', selectionStart: 0, selectionEnd: 0 });
  await page.clock.runFor(350);
  await expect(input).toHaveValue('item');
  expect(await requestTexts(), 'the external query replaces the composing draft').toEqual([
    ...restored,
    'page 4 for "item": done',
  ]);
});

test('numbers confirmed pages, ends just before an empty probe and keeps Next shut there', async ({
  page,
}) => {
  await expect(more(page)).toHaveCount(1);
  await expect(current(page, 'Open pages, compact')).toHaveText('Page 1 of at least 1');
  for (let to = 2; to <= 5; to += 1) await next(page, to);
  await expect(numbers(page)).toHaveText(pages(1, 2, 3, 4, 5));
  await expect(current(page, 'Open pages, compact')).toHaveText('Page 5 of at least 5');

  await next(page, 6);
  await expect(current(page)).toHaveText('Page 6');
  await expect(numbers(page)).toHaveCount(0);

  await step(page, 'Previous').click();
  await expect(numbers(page)).toHaveText(pages(1, 2, 3, 4, 5));
  await expect(more(page)).toHaveCount(0);
  await expect(current(page, 'Open pages, compact')).toHaveText('Page 5 / 5');
  await expect(step(page, 'Next')).toHaveAttribute('aria-disabled', 'true');
  // Each page number is one keyed Button: moving between confirmed pages keeps its node.
  await numbers(page).evaluateAll((buttons) =>
    buttons.forEach((button, at) => ((button as HTMLElement & { kept?: number }).kept = at)),
  );
  const sent = await requests(page).count();
  await step(page, 'Next').focus();
  await page.keyboard.press('Enter');
  await step(page, 'Previous').click();
  await expect(requests(page)).toHaveCount(sent + 1);
  await expect(requests(page).last()).toHaveText('page 4: done');
  await expect(pager(page).locator('[aria-current="page"]')).toHaveText('4');
  await expect(numbers(page)).toHaveText(pages(1, 2, 3, 4, 5));
  expect(
    await numbers(page).evaluateAll((buttons) =>
      buttons.every((button, at) => (button as HTMLElement & { kept?: number }).kept === at),
    ),
    'page button replaced when the current page moved',
  ).toBe(true);
});

test('a held or failed page is never an actionable number, and a retry confirms it', async ({
  page,
}) => {
  await next(page, 2);
  await page.getByRole('checkbox', { name: 'Hold requests' }).check();
  await step(page, 'Next').click();
  await expect(requests(page).last()).toHaveText('page 3: held');
  await expect(current(page)).toHaveText('Page 3');
  await expect(pager(page).getByRole('button', { name: 'Page 3' })).toHaveCount(0);

  await page.getByRole('checkbox', { name: 'Fail next' }).check();
  await page.getByRole('button', { name: 'Release' }).click();
  await expect(requests(page).last()).toHaveText('page 3: failed');
  await expect(page.locator('#open-status')).toHaveText('Status: error');
  await expect(pager(page).getByRole('button', { name: 'Page 3' })).toHaveCount(0);

  await page.getByRole('checkbox', { name: 'Hold requests' }).uncheck();
  await page.locator('.open-toolbar').getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(requests(page).last()).toHaveText('page 3: done');
  await expect(requests(page).filter({ hasText: /^page 3:/ })).toHaveCount(2);
  await expect(numbers(page)).toHaveText(pages(1, 2, 3));
  await expect(more(page)).toHaveCount(1);
});

test('a pager shown after returning from the frontier agrees with the first', async ({ page }) => {
  for (let to = 2; to <= 6; to += 1) await next(page, to);
  await step(page, 'Previous').click();
  await pager(page).getByRole('button', { name: 'Page 2', exact: true }).click();
  await expect(requests(page).last()).toHaveText('page 2: done');
  await page.getByRole('checkbox', { name: 'Show second pager' }).check();
  await expect(numbers(page, 'Second pages')).toHaveText(pages(1, 2, 3, 4, 5));
  await expect(numbers(page)).toHaveText(pages(1, 2, 3, 4, 5));
  await expect(more(page, 'Second pages')).toHaveCount(0);
  await expect(pager(page, 'Second pages').locator('[aria-current="page"]')).toHaveText('2');
});

test('a new search starts numbering again and a deep link waits for its page', async ({ page }) => {
  await next(page, 2);
  await next(page, 3);
  await page.getByRole('searchbox', { name: 'Search', exact: true }).fill('item 1');
  await expect(requests(page).last()).toHaveText('page 1 for "item 1": done');
  await expect(numbers(page)).toHaveText(pages(1));
  await expect(more(page)).toHaveCount(1);

  await page.getByRole('checkbox', { name: 'Hold requests' }).check();
  await page.getByRole('button', { name: 'Open page 4 of "item"' }).click();
  await expect(requests(page).last()).toHaveText('page 4 for "item": held');
  await expect(current(page)).toHaveText('Page 4');
  await expect(numbers(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Release' }).click();
  await expect(numbers(page)).toHaveText(pages(1, 2, 3, 4));
  await expect(more(page)).toHaveCount(1);
});

test('a focused page number that a reload retires hands focus to its own pager', async ({
  page,
}) => {
  await next(page, 2);
  await next(page, 3);
  await page.getByRole('checkbox', { name: 'Show second pager' }).check();
  await expect(numbers(page, 'Second pages')).toHaveText(pages(1, 2, 3));
  await page.getByRole('checkbox', { name: 'Hold requests' }).check();
  const second = pager(page, 'Second pages');
  await second.getByRole('button', { name: 'Page 3', exact: true }).focus();
  // A programmatic click keeps focus on the page number while the listing is replaced.
  await page
    .getByRole('button', { name: 'Reload' })
    .evaluate((button: HTMLElement) => button.click());
  await expect(numbers(page, 'Second pages')).toHaveCount(0);
  await expect(second.getByRole('button', { name: 'Previous', exact: true })).toBeFocused();
});

test('known-count pagers keep their default focus behaviour', async ({ page }) => {
  await page.goto('/#/table/composed');
  const objects = page.getByRole('navigation', { name: 'Objects pages', exact: true });
  await objects.getByRole('button', { name: 'Page 2', exact: true }).focus();
  // The filter leaves one page, removing the focused number without moving focus anywhere.
  await page
    .getByRole('button', { name: 'Filter png names containing report' })
    .evaluate((button: HTMLElement) => button.click());
  await expect(objects.locator('.hielo-pagination__page')).toHaveCount(1);
  await expect(objects.locator(':focus')).toHaveCount(0);
});
