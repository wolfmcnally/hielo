import { expect, test, type Locator, type Page } from '@playwright/test';

import { recordAnnouncements } from './fixtures';

// The substitute-catalogue check over #/locale. With the pseudo catalogue every Hielo string is
// marked ⟦…⟧ and the page's own data «…»; formatted dates sit in [data-intl]. A letter left once
// those are removed is a string that did not come from the catalogue. The check reads text
// nodes and naming attributes under every Hielo root, open dialog and popover, and the drag
// layer's floating label.
async function unmarked(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    // Every outermost Hielo part (an element with a hielo- class), open dialogs and popovers, and
    // the drag layer's label under the body. The layout classes hold the application's own
    // content, so an element whose only Hielo classes are layout classes is not a part; a part
    // that also carries a layout class still is, and so are the parts inside a layout element.
    const layout = /^hielo-(?:space-between|box|grid)(?:--|$)/;
    const isPart = (element: Element) =>
      [...element.classList].some((name) => name.startsWith('hielo-') && !layout.test(name));
    const outermost = (element: Element) => {
      for (let up = element.parentElement; up !== null; up = up.parentElement) {
        if (isPart(up)) return false;
      }
      return true;
    };
    const roots = [
      ...[...document.querySelectorAll('[class*="hielo-"]')].filter(
        (element) => isPart(element) && outermost(element),
      ),
      ...document.querySelectorAll('dialog[open], [popover]:popover-open'),
    ];
    const names = [
      'aria-label',
      'aria-description',
      'aria-valuetext',
      'title',
      'placeholder',
      'alt',
    ];
    const found = new Set<string>();
    const check = (text: string) => {
      const rest = text.replace(/⟦[^⟧]*⟧/g, '').replace(/«[^»]*»/g, '');
      // Formatted numbers and a few structural symbols may stand outside the catalogue;
      // anything else (a letter, a quotation mark, an arrow) did not come from it.
      if (!/^[\s\p{Nd}.,:;/%+\-–()…]*$/u.test(rest)) {
        found.add(text.trim());
      }
    };
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (node.parentElement?.closest('[data-intl], style, script') == null) {
          check(node.textContent ?? '');
        }
      }
      for (const element of [root, ...root.querySelectorAll('*')]) {
        for (const name of names) {
          const value = element.getAttribute(name);
          if (value !== null) {
            check(value);
          }
        }
      }
    }
    return [...found];
  });
}

async function expectMarked(page: Page, step: string): Promise<void> {
  expect(await unmarked(page), `${step}: a string did not come from the catalogue`).toEqual([]);
}

const section = (page: Page, id: string) => page.locator(`section[aria-labelledby="${id}"]`);
const table = (page: Page) => section(page, 'locale-table').locator('.hielo-table');
// The Folders tree, not the Move dialog's destination tree inside it.
const tree = (page: Page) => section(page, 'locale-tree').locator('.hielo-tree').first();
const rows = (page: Page) => table(page).locator('tbody tr[data-row-key]');
const treeItem = (page: Page, name: string) =>
  tree(page)
    .getByRole('tree', { name: '«Folders»' })
    .locator(`[role="treeitem"][data-label="${name}"]`);
const live = (scope: Locator, politeness: 'polite' | 'assertive') =>
  scope.locator(`[aria-live="${politeness}"]`);
const pages = (page: Page) => table(page).getByRole('navigation', { name: /pages/ });

async function open(page: Page, query = '') {
  await page.goto(`/?messages=pseudo${query}#/locale`);
  await expect(rows(page).first()).toBeVisible();
  await expect(tree(page).getByRole('treeitem').first()).toBeVisible();
}

test.describe('the pseudo catalogue over every surface', () => {
  test('the checker sees the English catalogue as unmarked', async ({ page }) => {
    // A checker that can only pass proves nothing: English must trip it.
    await page.goto('/#/locale');
    await expect(rows(page).first()).toBeVisible();
    expect(await unmarked(page)).toEqual(expect.arrayContaining(['Refresh']));
  });

  test('the checker reads a standalone part and flags a symbol outside the catalogue', async ({
    page,
  }) => {
    await open(page);
    await expectMarked(page, 'before');
    // A Hielo part that also carries a layout class is still scanned; an application group that
    // carries only layout classes is not.
    await section(page, 'locale-tree')
      .locator('.hielo-pagination')
      .evaluate((pager) => {
        pager.classList.add('hielo-space-between', 'hielo-space-between--horizontal');
        pager.append(Object.assign(document.createElement('span'), { textContent: '→' }));
      });
    await page.getByRole('group', { name: 'Simulated server' }).evaluate((group) => {
      if (!group.classList.contains('hielo-space-between')) throw new Error('not a layout group');
    });
    expect(await unmarked(page)).toEqual(['→']);
  });

  test('the page as first shown, with the empty, no-data and unsupported states', async ({
    page,
  }) => {
    await open(page);
    await expectMarked(page, 'first shown');
    // A search the provider refuses once rows are shown: its reason, and no Retry.
    const unsearchable = section(page, 'locale-empty').locator('.hielo-table').last();
    await expect(unsearchable.getByRole('row', { name: '«one»' })).toBeVisible();
    await unsearchable.getByRole('searchbox').fill('x');
    // The short error over the kept rows (its announcement says the same in a live region).
    await expect(unsearchable.locator('.hielo-table__alert')).toHaveText(
      "⟦This source can't search text.⟧",
    );
    await expect(unsearchable.getByRole('button', { name: '⟦Retry⟧' })).toHaveCount(0);
    await expectMarked(page, 'unsupported query');
  });

  test('menus, selection, sorting, paging and actions', async ({ page }) => {
    await open(page);
    const first = rows(page).first();
    await first.getByRole('button', { name: /Actions for/ }).click();
    await expect(page.getByRole('menuitem').first()).toBeVisible();
    await expectMarked(page, 'row actions menu');
    await page.keyboard.press('Escape');

    await table(page)
      .getByRole('checkbox', { name: /Select all on this page/ })
      .check();
    const summary = table(page).locator('.hielo-table__summary');
    await expect(summary).toBeVisible();
    await expect(summary).toContainText('5⟦ selected⟧');
    await table(page).getByRole('button', { name: '⟦Actions⟧', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: '«Break»' })).toBeVisible();
    await expectMarked(page, 'bulk actions menu');
    await page.getByRole('menuitem', { name: '«Break»' }).click();
    await expect(table(page)).toContainText('«The action broke»');
    await expectMarked(page, 'failed action');

    await table(page).getByRole('button', { name: '«Name»', exact: true }).click();
    await expect(live(table(page), 'polite').last()).toHaveText(/⟦Sorted by ⟧/);
    await expectMarked(page, 'sorted');

    const second = pages(page).getByRole('button', { name: '⟦Page ⟧2', exact: true });
    await second.click();
    await expect(second).toHaveAttribute('aria-current', /page|true/);
    await expectMarked(page, 'second page');
  });

  test('preferences and editing, saved and rejected', async ({ page }) => {
    await open(page);
    await table(page).getByRole('button', { name: '⟦Preferences⟧' }).click();
    const preferences = page.getByRole('dialog');
    await expect(preferences).toBeVisible();
    await expectMarked(page, 'preferences');
    await page.keyboard.press('Escape');
    await expect(preferences).toBeHidden();

    const first = rows(page).first();
    await first.getByRole('button', { name: /⟦Edit ⟧/ }).click();
    const field = first.getByRole('textbox');
    await field.fill('bad');
    await page.keyboard.press('Enter');
    await expect(first).toContainText('«Not that name»');
    await expectMarked(page, 'invalid edit');
    await field.fill('reject');
    await page.keyboard.press('Enter');
    await expect(first).toContainText('«The store refused the name»');
    await expectMarked(page, 'rejected save');
    await field.fill('renamed.csv');
    await page.keyboard.press('Enter');
    await expect(first.getByRole('textbox')).toHaveCount(0);
    await expectMarked(page, 'saved edit');
  });

  test('the property filter: suggestions, a refused commit, a failed load and a token form', async ({
    page,
  }) => {
    await open(page);
    const input = table(page).getByRole('combobox', { name: /⟦Filter ⟧/ });
    await input.click();
    await expect(page.getByRole('option', { name: '«Type»' })).toBeVisible();
    await expectMarked(page, 'property suggestions');

    await input.fill('«Size» < big');
    await input.press('Enter');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expectMarked(page, 'refused commit');

    await page.getByRole('checkbox', { name: 'Fail the next suggestion request' }).check();
    await input.fill('«Name» = ');
    await expect(page.getByRole('option', { name: /⟦Retry/ })).toBeVisible();
    await expect(
      table(page).locator('[aria-live]', { hasText: "⟦Couldn't load values⟧" }),
      'the failure was not announced',
    ).toHaveCount(1);
    await expectMarked(page, 'failed suggestions');
    await page.getByRole('option', { name: /⟦Retry/ }).click();
    await expect(page.getByRole('option', { name: /«report-001\.csv»/ })).toBeVisible();
    await expectMarked(page, 'retried suggestions');

    await input.fill('«Type» = «csv»');
    await input.press('Enter');
    const token = table(page).getByRole('button', { name: /⟦Edit filter/ });
    await expect(token).toBeVisible();
    await expect(live(table(page), 'polite').last()).toHaveText(/⟦Filter added/);
    await expectMarked(page, 'token added');
    await token.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectMarked(page, 'token form');
  });

  test('every table and tree state', async ({ page }) => {
    await page.goto('/?messages=pseudo&hold&fail#/locale');
    await expect(table(page).locator('[data-hielo-skeleton]')).toBeVisible();
    await expect(tree(page).locator('[data-hielo-skeleton]')).toBeVisible();
    await expectMarked(page, 'held first load');
    await page.getByRole('checkbox', { name: 'Hold requests' }).uncheck();
    await page.getByRole('button', { name: 'Release held requests' }).click();
    await expect(table(page)).toContainText('«The object store is unavailable (simulated)»');
    await expect(tree(page)).toContainText('«The folder service is unavailable»');
    await expectMarked(page, 'failed first load');

    await page.getByRole('checkbox', { name: 'Fail requests' }).uncheck();
    await table(page).getByRole('button', { name: '⟦Retry⟧' }).click();
    await tree(page).getByRole('button', { name: '⟦Retry⟧' }).click();
    await expect(rows(page).first()).toBeVisible();
    await expect(tree(page).getByRole('treeitem').first()).toBeVisible();

    await page.getByRole('checkbox', { name: 'Fail requests' }).check();
    await table(page).getByRole('button', { name: '⟦Refresh⟧' }).click();
    // The alert's own Retry: the live region may still hold the earlier failure's words.
    await expect(table(page).getByRole('button', { name: '⟦Retry⟧' })).toBeVisible();
    await expect(rows(page).first()).toBeVisible();
    await expectMarked(page, 'refresh alert');
    await page.getByRole('checkbox', { name: 'Fail requests' }).uncheck();

    await page.getByRole('checkbox', { name: 'Fail requests' }).check();
    await section(page, 'locale-tree').getByRole('searchbox').fill('a');
    await expect(tree(page).getByRole('button', { name: '⟦Retry⟧' })).toBeVisible();
    await expect(tree(page).getByRole('treeitem').first()).toBeVisible();
    await expectMarked(page, 'tree refresh alert');
    await page.getByRole('checkbox', { name: 'Fail requests' }).uncheck();
    await tree(page).getByRole('button', { name: '⟦Retry⟧' }).click();
    await expect(tree(page).getByRole('button', { name: '⟦Retry⟧' })).toHaveCount(0);

    await treeItem(page, '«beta»').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tree(page).getByRole('treeitem', { name: /⟦, retry⟧$/ })).toBeVisible();
    await expectMarked(page, 'subtree failure');

    await table(page)
      .getByRole('searchbox', { name: /⟦Search ⟧/ })
      .fill('zzz');
    await expect(table(page).getByRole('heading', { name: /⟦No matches/ })).toBeVisible();
    await section(page, 'locale-tree').getByRole('searchbox', { name: '⟦Search⟧' }).fill('zzz');
    await expect(tree(page).getByText(/⟦No matches/)).toBeVisible();
    await expectMarked(page, 'no matches');
  });

  test('an empty later page, without counts', async ({ page }) => {
    await open(page, '&nocounts');
    const next = pages(page).getByRole('button', { name: '⟦Next⟧' });
    const emptyPage = table(page).getByText(/⟦No resources on this page/);
    // Without a total every full page offers a next one; 120 objects fill 24 pages of 5.
    for (let step = 0; step < 24; step += 1) {
      await next.click();
      await expect(table(page).locator('tbody tr[data-stale]')).toHaveCount(0);
      await expect(rows(page).or(emptyPage).first()).toBeVisible();
    }
    await expect(emptyPage).toBeVisible();
    await expect(table(page).getByRole('button', { name: '⟦Previous page⟧' })).toBeVisible();
    await expectMarked(page, 'empty later page');
  });

  test('renaming, rearranging by keyboard and pointer, and the Move dialog', async ({ page }) => {
    await open(page);
    await treeItem(page, '«alpha»').focus();
    await page.keyboard.press('F2');
    const field = tree(page).getByRole('textbox');
    await field.fill('bad');
    await page.keyboard.press('Enter');
    await expect(tree(page)).toContainText('«Not that name»');
    await expectMarked(page, 'invalid rename');
    await page.keyboard.press('Escape');

    await page.getByRole('checkbox', { name: 'Hold saves and moves' }).check();
    // The pointer works in the viewport; the tree starts below it.
    await tree(page).scrollIntoViewIfNeeded();
    const from = treeItem(page, '«alpha»').locator('.hielo-tree__label').first();
    const start = (await from.boundingBox())!;
    const onto = (await treeItem(page, '«beta»').boundingBox())!;
    await page.mouse.move(start.x + 8, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(start.x + 14, start.y + start.height / 2 + 6, { steps: 2 });
    await page.mouse.move(onto.x + onto.width / 2, onto.y + onto.height / 2, { steps: 8 });
    await expect(treeItem(page, '«beta»')).toHaveAttribute('data-drop', 'inside');
    await expect(page.locator('.hielo-drag-label')).toContainText('«alpha»');
    await expectMarked(page, 'dragging');
    await page.mouse.up();
    await expect(live(tree(page), 'polite').first()).toHaveText(/^⟦Moving ⟧/);
    await expectMarked(page, 'pending move');
    await page.getByRole('button', { name: 'Release held requests' }).click();
    await expect(live(tree(page), 'polite').first()).toHaveText(/^⟦Moved ⟧«alpha»/);
    await expectMarked(page, 'settled move');
    await page.getByRole('checkbox', { name: 'Hold saves and moves' }).uncheck();

    await treeItem(page, '«gamma»').focus();
    await page.keyboard.press('Shift+F10');
    await expect(page.getByRole('menuitem').first()).toBeFocused();
    await expectMarked(page, 'item menu');
    await page.getByRole('menuitem', { name: '⟦Move…⟧' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('tree')).toBeVisible();
    await expectMarked(page, 'Move dialog');
    await dialog.locator('[role="treeitem"][data-label="«beta»"]').click();
    await dialog.getByRole('button', { name: '⟦Move⟧', exact: true }).click();
    await expect(live(tree(page), 'polite').first()).toHaveText('⟦Moved ⟧«gamma»⟦ into ⟧«beta»');
    await expectMarked(page, 'moved through the dialog');
  });
});

test('switching the catalogue and locale on a mounted page reaches held work and open messages', async ({
  page,
}) => {
  await open(page);
  await page.getByRole('checkbox', { name: 'Hold saves and moves' }).check();
  // A save and a move waiting on the server.
  const first = rows(page).first();
  await first.getByRole('button', { name: /⟦Edit ⟧/ }).click();
  await first.getByRole('textbox').fill('held.csv');
  await page.keyboard.press('Enter');
  // Let the saving editor render before focus leaves it: WebKit can otherwise scroll back to the
  // field when it renders it read-only beside its spinner, after the tree item took focus a
  // few milliseconds later, which no person moves focus fast enough to meet.
  await expect(first.getByRole('textbox')).toHaveAttribute('readonly');
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await treeItem(page, '«gamma»').focus();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: '⟦Move…⟧' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('[role="treeitem"][data-label="«alpha»"]').click();
  await dialog.getByRole('button', { name: '⟦Move⟧', exact: true }).click();
  await expect(live(tree(page), 'polite').first()).toHaveText(/^⟦Moving ⟧/);
  // A filter whose result the server holds, so its announcement is still to come.
  const input = table(page).getByRole('combobox', { name: /⟦Filter ⟧/ });
  await page.getByRole('checkbox', { name: 'Hold requests' }).check();
  await input.fill('«Type» = «csv»');
  await input.press('Enter');
  await expect(table(page).getByRole('button', { name: /⟦Edit filter/ })).toBeVisible();
  // Open refusals Hielo words: the property filter's, and a rename left empty.
  await input.fill('«Size» < big');
  await input.press('Enter');
  const reason = table(page).locator('.hielo-property-filter__error');
  await expect(reason).toContainText('⟦');
  await treeItem(page, '«beta»').focus();
  await page.keyboard.press('F2');
  await tree(page).getByRole('textbox').fill('');
  await page.keyboard.press('Enter');
  await expect(tree(page)).toContainText('⟦Enter a name⟧');
  // Said before the switch (the announcer publishes a moment later), so not recorded below.
  await expect(tree(page).locator('[aria-live]', { hasText: '⟦Enter a name⟧' })).toHaveCount(1);
  const said = await recordAnnouncements(page);

  await page.getByLabel('Catalogue').selectOption('english');
  await page.getByLabel('Locale').selectOption('de-DE');
  await expect(table(page).getByRole('button', { name: 'Refresh' })).toBeVisible();
  await expect(reason, 'the open refusal kept the old catalogue').not.toContainText('⟦');
  await expect(reason).not.toBeEmpty();
  // The open message itself; the live region keeps what it already said.
  await expect(
    tree(page).getByRole('textbox'),
    'the open rename message kept the old catalogue',
  ).toHaveAccessibleDescription('Enter a name');
  await page.keyboard.press('Escape');
  await page.getByRole('checkbox', { name: 'Hold requests' }).uncheck();
  await page.getByRole('button', { name: 'Release held requests' }).click();
  await expect(live(tree(page), 'polite').first()).toHaveText('Moved gamma into alpha');
  await expect
    .poll(said, { message: 'a held result was announced in the old catalogue' })
    .toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^Saved /),
        expect.stringMatching(/^Filter added: Type is csv\. /),
      ]),
    );
  expect((await said()).join('\n')).not.toContain('⟦');
  // Live regions keep what they already said; everything else is in the new catalogue.
  const shown = await page.locator('main').evaluate((main) => {
    const copy = main.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[aria-live]').forEach((region) => region.remove());
    return copy.textContent ?? '';
  });
  expect(shown, 'a string kept the old catalogue').not.toContain('⟦');
  // The inherited locale formats sizes and dates.
  // The filtered page: invoice-006.csv is the second row.
  await expect(rows(page).nth(1)).toContainText('1,4 MB');
  await expect(rows(page).nth(1).locator('[data-intl="date"]')).toHaveText('06.11.2026, 01:05');
});

test('a German locale formats counts, sizes and dates', async ({ page }) => {
  await page.goto('/?locale=de-DE#/locale');
  await expect(rows(page).first()).toBeVisible();
  const first = rows(page).first();
  const modified = await first.locator('[data-intl="date"]').textContent();
  const expected = await page.evaluate(() =>
    new Intl.DateTimeFormat('de-DE', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(2026, 10, 1))),
  );
  expect(modified, 'the date was not formatted for de-DE in UTC').toBe(expected);
  await expect(rows(page).nth(1)).toContainText('286,6 KB');
  await page.goto('/?locale=de-DE#/scale/flat/table');
  const germanCount = page.getByText(/^\d{1,3}(\.\d{3})+ resources$/).first();
  await expect(germanCount).toBeVisible();
  const main = page.locator('main');
  const selector = page.getByRole('combobox', { name: 'Language', exact: true });
  await expect(main).toHaveAttribute('lang', 'en-US');
  const packURL = '/?locale=de-DE&pack=ar-SA-u-nu-arab#/scale/flat/table';
  const before = await germanCount.elementHandle();
  const digits = (await germanCount.innerText()).replace(/\D/g, '');
  const formatted = await page.evaluate(
    (count) => new Intl.NumberFormat('ar-SA').format(count),
    Number(digits),
  );
  await expect(selector.getByRole('option', { name: 'العربية' })).toHaveAttribute('lang', 'ar-SA');
  await selector.selectOption('ar-SA');
  const arabicCount = main.getByText(`${formatted} مورد`, { exact: true }).first();
  await expect(
    arabicCount,
    'the selected pack did not reach the mounted resource count',
  ).toBeVisible();
  expect(await arabicCount.evaluate((node, earlier) => node === earlier, before)).toBe(true);
  await expect(main).toHaveAttribute('lang', 'ar-SA');
  await expect(main).toHaveCSS('direction', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(
    page.getByRole('combobox', { name: 'اللغة', exact: true }).locator('..'),
  ).toHaveAttribute('dir', 'rtl');
  await page.getByTestId('playground-catalogue').selectOption('pseudo');
  const pseudoCount = main.getByText(`${formatted}⟦ resources⟧`, { exact: true }).first();
  await expect(pseudoCount).toBeVisible();
  expect(
    await pseudoCount.evaluate((node) => node.closest('[lang]')?.getAttribute('lang')),
    'the English pseudo count inherited the pack language',
  ).toBe('en-US');
  await expect(main).toHaveCSS('direction', 'rtl');
  await expect(
    page.getByRole('combobox', { name: 'اللغة', exact: true }).locator('..'),
  ).toHaveAttribute('lang', 'ar-SA');

  await page.goto(packURL);
  await expect(arabicCount).toBeVisible();
  const activeCount = await arabicCount.elementHandle();
  const diagnostic = page.getByTestId('playground-format-locale');
  await expect(
    diagnostic,
    'the format-only choice is already selected while a pack is active',
  ).toHaveValue('');
  await diagnostic.selectOption('de-DE');
  const german = await page.evaluate(
    (count) => new Intl.NumberFormat('de-DE').format(count),
    Number(digits),
  );
  const restoredCount = main.getByText(`${german} resources`, { exact: true }).first();
  await expect(restoredCount, 'the diagnostic did not restore German formatting').toBeVisible();
  expect(
    await restoredCount.evaluate((node, earlier) => node === earlier, activeCount),
    'the format-only diagnostic replaced the mounted count',
  ).toBe(true);
  await page.goto('/?locale=de-DE&pack=zz-ZZ#/scale/flat/table');
  await expect(germanCount, 'an unknown pack displaced the format-only locale').toBeVisible();

  await page.goto('/');
  const homeCount = main.getByTestId('playground-home-count').locator('.hielo-resource-count');
  const mounted = await homeCount.elementHandle();
  const language = page.locator('[data-hielo-language]');
  const wording = {
    'en-US': '{n} resources',
    'es-ES': '{n} recursos',
    'de-DE': '{n} Ressourcen',
    'fr-FR': '{n} ressources',
    'ru-RU': '{n} ресурса',
    'hi-IN': '{n} संसाधन',
    'ko-KR': '리소스 {n}개',
    'th-TH': 'ทรัพยากร {n} รายการ',
    'ja-JP': 'リソース：{n}件',
    'zh-CN': '{n} 项资源',
    'he-IL': '{n} משאבים',
    'ar-SA': '{n} موارد',
  };
  await expect(language.locator('option')).toHaveCount(Object.keys(wording).length);
  for (const [tag, phrase] of Object.entries(wording)) {
    await language.selectOption(tag);
    await expect(main).toHaveAttribute('lang', tag);
    await expect(main).toHaveCSS('direction', tag === 'ar-SA' || tag === 'he-IL' ? 'rtl' : 'ltr');
    const digits = await page.evaluate((locale) => new Intl.NumberFormat(locale).format(3), tag);
    await expect(homeCount, `the mounted playground rendered ${tag}`).toHaveText(
      phrase.replace('{n}', digits),
    );
    expect(await homeCount.evaluate((node, earlier) => node === earlier, mounted)).toBe(true);
  }
  console.log(`Localized playground choices observed: ${Object.keys(wording).join(', ')}`);
});

test('a catalogue switch rewords the floating label of a drag in progress', async ({ page }) => {
  await open(page);
  await tree(page).scrollIntoViewIfNeeded();
  const start = (await treeItem(page, '«alpha»')
    .locator('.hielo-tree__label')
    .first()
    .boundingBox())!;
  const onto = (await treeItem(page, '«gamma»').boundingBox())!;
  await page.mouse.move(start.x + 8, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + 14, start.y + start.height / 2 + 6, { steps: 2 });
  await page.mouse.move(onto.x + onto.width / 2, onto.y + onto.height / 2, { steps: 8 });
  const label = page.locator('.hielo-drag-label');
  await expect(label).toContainText('«alpha»');
  await expect(label).toContainText('«Gamma is read-only»');
  // The refused target is gamma, under the still pointer, before and after the switch: only the
  // catalogue changes, so the label must follow it without the pointer moving.
  const gamma = tree(page).locator(
    '[role="treeitem"][data-label="«gamma»"], [role="treeitem"][data-label="gamma"]',
  );
  await expect(gamma).toHaveAttribute('data-drop', 'refused');
  // The switch rewords the page above the tree, which moves the tree under the still pointer by
  // an amount that depends on the system fonts, sometimes off gamma. The drag hit-tests every
  // frame, so the tree is scrolled back to where it was within the switch's own task, before
  // the next frame, and the pointer stays on gamma.
  const row = (await gamma.elementHandle())!;
  await page.getByLabel('Catalogue').evaluate(async (select: HTMLSelectElement, row) => {
    const top = row.getBoundingClientRect().top;
    select.value = 'english';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    for (let turn = 0; row.getAttribute('data-label') !== 'gamma'; turn += 1) {
      if (turn === 100) throw new Error('the tree was not reworded within the switch');
      await Promise.resolve();
    }
    window.scrollBy(0, row.getBoundingClientRect().top - top);
  }, row);
  await expect(gamma, 'the switch moved the drop target').toHaveAttribute('data-drop', 'refused');
  await expect(label, 'the floating label kept the old words').toHaveText(
    /^alpha\s*Can't move into gamma: Gamma is read-only$/,
  );
  // Leaving the refused row for no target at all, in one move, clears its refusal: the label
  // never keeps a stale reason.
  const outside = (await tree(page).boundingBox())!;
  await page.mouse.move(outside.x + outside.width / 2, outside.y - 24);
  await expect(label).toHaveText(/^alpha$/);
  await expect(gamma).not.toHaveAttribute('data-drop');
  await page.keyboard.press('Escape');
  await page.mouse.up();
});
