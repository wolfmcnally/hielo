import { expect, test, type Locator, type Page } from '@playwright/test';

// The choice dropdown holding a windowed listbox, through the public Select of a thousand hosts
// between a header and a footer: the list is fitted to the panel's room and owns its scrolling,
// which the panel's re-placement keeps.

/** Shortens the viewport, so the list's 20rem outgrows the panel's room while its 6rem minimum
 * and the header and footer still fit, and finds the Host Select, its listbox (by id: closed, it
 * is hidden) and the panel around them. */
async function host(
  page: Page,
  height = 520,
  width = 900,
): Promise<{ combobox: Locator; list: Locator; panel: Locator }> {
  await page.setViewportSize({ width, height });
  await page.goto('/#/primitives/choice');
  const combobox = page.locator('#example-choice').getByRole('combobox', { name: 'Host' });
  await combobox.scrollIntoViewIfNeeded();
  const list = page.locator(`[id="${await combobox.getAttribute('aria-controls')}"]`);
  return { combobox, list, panel: list.locator('..') };
}

async function openList(page: Page): Promise<{ combobox: Locator; list: Locator; panel: Locator }> {
  const found = await host(page);
  await found.combobox.focus();
  await found.combobox.press('ArrowDown');
  await expect(found.combobox).toHaveAttribute('aria-expanded', 'true');
  await expect
    .poll(() => found.panel.evaluate((element) => element.scrollHeight - element.clientHeight), {
      message: 'the panel had nothing to scroll, leaving one scroller',
    })
    .toBeLessThanOrEqual(1);
  return found;
}

/** Whether `inner` lies wholly inside `outer`'s box, with sub-pixel slack. */
async function within(outer: Locator, inner: Locator): Promise<boolean> {
  const [a, b] = await Promise.all([outer.boundingBox(), inner.boundingBox()]);
  return a !== null && b !== null && b.y >= a.y - 1 && b.y + b.height <= a.y + a.height + 1;
}

/** Waits out `count` animation frames in the page. */
function frames(page: Page, count: number): Promise<void> {
  return page.evaluate(async (frameCount) => {
    for (let at = 0; at < frameCount; at += 1) {
      await new Promise((next) => requestAnimationFrame(next));
    }
  }, count);
}

const option = (list: Locator, value: string) => list.locator(`[data-value="${value}"]`);

for (const direction of ['ltr', 'rtl'] as const) {
  test(`a choice popup uses viewport room and aligns at inline start in ${direction}`, async ({
    page,
  }) => {
    const { combobox, list, panel } = await host(page, 800, 1200);
    await page
      .locator('#example-choice')
      .evaluate((element, direction) => element.setAttribute('dir', direction), direction);
    await combobox.evaluate((element) => {
      Object.assign(element.style, {
        position: 'fixed',
        top: '80px',
        insetInlineStart: '30%',
        width: '160px',
      });
    });
    await list.evaluate((element) => (element.style.blockSize = '32rem'));
    const header = panel.getByText('Fleet hosts', { exact: true });
    const footer = panel.getByText('1,000 hosts in this account.', { exact: true });
    await header.evaluate((element) => {
      element.style.display = 'block';
      element.style.width = '40rem';
    });

    await combobox.press('ArrowDown');
    await expect(panel).toHaveAttribute('data-placement', 'bottom-start');
    const [anchorBox, popupBox, rem] = await Promise.all([
      combobox.boundingBox(),
      panel.boundingBox(),
      page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize)),
    ]);
    expect(popupBox!.width).toBeGreaterThan(32 * rem);
    expect(popupBox!.height).toBeGreaterThan(24 * rem);
    expect(popupBox!.y).toBeGreaterThan(anchorBox!.y + anchorBox!.height);
    expect(popupBox!.y + popupBox!.height).toBeLessThanOrEqual(800 - 8);
    const startDifference =
      direction === 'rtl'
        ? popupBox!.x + popupBox!.width - (anchorBox!.x + anchorBox!.width)
        : popupBox!.x - anchorBox!.x;
    expect(Math.abs(startDifference)).toBeLessThanOrEqual(1);

    await combobox.press('End');
    const last = option(list, 'juliet-100');
    await expect
      .poll(async () => (await within(list, last)) && (await within(panel, last)))
      .toBe(true);
    expect(await within(panel, header)).toBe(true);
    expect(await within(panel, footer)).toBe(true);
    expect(await panel.evaluate((element) => element.scrollTop)).toBe(0);
    await expect(combobox).toBeFocused();
  });
}

test('a windowed Select fits its list to the panel and reveals far options itself', async ({
  page,
}) => {
  const { combobox, list, panel } = await openList(page);
  expect(await within(panel, list), 'the list fitted inside the panel').toBe(true);
  const footer = panel.getByText('1,000 hosts in this account.');
  expect(await within(panel, footer), 'the footer stayed visible beside the list').toBe(true);
  const last = option(list, 'juliet-100');
  await expect(last, 'the list rendered only the hosts near view').toHaveCount(0);
  // A frame after opening, WebKit has not yet rendered the window: the pinned row arrives later.
  await frames(page, 2);
  await combobox.press('End');
  await expect
    .poll(() => within(list, last), { message: 'End revealed the last host inside the list' })
    .toBe(true);
  expect(await panel.evaluate((element) => element.scrollTop), 'the panel stayed put').toBe(0);
  await combobox.press('Home');
  await expect.poll(() => within(list, option(list, 'alpha-001'))).toBe(true);
  await combobox.press('End');
  await combobox.press('Enter');
  await expect(page.getByTestId('choice-host')).toHaveText('juliet-100');
  await combobox.press('ArrowDown');
  await expect
    .poll(() => within(list, last), { message: 'reopening revealed the chosen host once rendered' })
    .toBe(true);
  await expect(combobox).toBeFocused();
});

test('reopening on a chosen host just out of view reveals it', async ({ page }) => {
  const { combobox, list } = await openList(page);
  await combobox.pressSequentially('alpha-015');
  const chosen = option(list, 'alpha-015');
  await expect.poll(() => within(list, chosen)).toBe(true);
  // Once the reveal has settled, back at the top: the chosen host, among the first rows
  // rendered, sits below the list's view, where a closed list keeps it.
  await frames(page, 10);
  await list.evaluate((element) => (element.scrollTop = 0));
  await expect.poll(() => within(list, chosen)).toBe(false);
  await combobox.press('Enter');
  await expect(page.getByTestId('choice-host')).toHaveText('alpha-015');
  await combobox.press('ArrowDown');
  await expect(combobox).toHaveAttribute('aria-expanded', 'true');
  await expect(chosen).toHaveCount(1);
  await expect
    .poll(() => within(list, chosen), {
      message: 'the reopened list left its chosen host below the view',
    })
    .toBe(true);
});

test('reopening on the last host from another reveals it once its row renders', async ({
  page,
}) => {
  const { combobox, list } = await openList(page);
  await combobox.pressSequentially('alpha-015');
  await combobox.press('Enter');
  await expect(page.getByTestId('choice-host')).toHaveText('alpha-015');
  // Up opens on the last host: a new active option, far from any row the list renders.
  await combobox.press('ArrowUp');
  await expect(combobox).toHaveAttribute('aria-expanded', 'true');
  await expect
    .poll(() => within(list, option(list, 'juliet-100')), {
      message: 'a reveal requested before its row rendered was dropped',
    })
    .toBe(true);
});

test('new options that move the active host reveal it where it now is', async ({ page }) => {
  const { combobox, list } = await host(page);
  await page.getByRole('button', { name: 'Refresh hosts in a second' }).click();
  await combobox.focus();
  await combobox.press('ArrowDown');
  await expect(combobox).toHaveAttribute('aria-expanded', 'true');
  const moved = option(list, 'alpha-001');
  await expect(moved).toHaveAttribute('aria-selected', 'false');
  // The refresh moves alpha-001, still active, to the last row after the hosts and the heading.
  await expect(moved).toHaveAttribute('data-index', '1000');
  expect(await combobox.getAttribute('aria-activedescendant')).toBe(await moved.getAttribute('id'));
  await expect
    .poll(() => within(list, moved), { message: 'new options left the moved host out of view' })
    .toBe(true);
});

test('a new group heading reveals the active host at the same option index', async ({ page }) => {
  const { combobox, list, panel } = await host(page);
  // Match the row estimate and disable native anchoring so the refresh moves the row itself.
  await page.addStyleTag({
    content: `[id="${await list.getAttribute('id')}"] { overflow-anchor: none; }
      [id="${await list.getAttribute('id')}"] [data-index] {
        box-sizing: border-box;
        block-size: 32px;
        padding-block: 4px;
      }`,
  });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  await page.getByRole('button', { name: 'Refresh hosts in a second' }).press('Enter');
  await combobox.press('ArrowDown');
  await combobox.press('b');
  await page.clock.runFor(200);

  const active = option(list, 'bravo-001');
  await expect(active).toHaveAttribute('aria-posinset', '101');
  await expect(active).toHaveAttribute('data-index', '100');
  const id = (await active.getAttribute('id'))!;
  await expect(combobox).toHaveAttribute('aria-activedescendant', id);
  expect(await within(panel, list), 'the list fitted inside the short panel').toBe(true);
  const roomBelow = () =>
    active.evaluate((row) => {
      const listbox = row.closest('[role="listbox"]')!;
      return (
        listbox.getBoundingClientRect().top +
        listbox.clientTop +
        listbox.clientHeight -
        row.getBoundingClientRect().bottom
      );
    });
  // Leave less than a heading's height below the active row.
  await list.evaluate((element, room) => (element.scrollTop += 3 - room), await roomBelow());
  await page.clock.runFor(100);
  expect(await roomBelow()).toBeGreaterThanOrEqual(0);
  expect(await roomBelow()).toBeLessThan(6);
  const pageOffset = await page.evaluate(() => window.scrollY);

  await page.clock.runFor(1000);
  await expect(
    list.getByRole('group', { name: 'Bravo' }).getByRole('option', { name: 'bravo-001' }),
  ).toHaveCount(1);
  await expect(active).toHaveAttribute('data-index', '101');
  await expect(active).toHaveAttribute('id', id);
  await expect(combobox).toHaveAttribute('aria-activedescendant', id);
  expect(
    await roomBelow(),
    'the heading left the same-index active host clipped',
  ).toBeGreaterThanOrEqual(-1);
  expect(await within(list, active)).toBe(true);
  expect(await within(panel, active)).toBe(true);
  expect(await panel.evaluate((element) => element.scrollTop)).toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(pageOffset);
  await expect(combobox).toBeFocused();
});

test('typeahead reaches a host the windowed list has not rendered', async ({ page }) => {
  const { combobox, list, panel } = await openList(page);
  const target = option(list, 'juliet-001');
  await expect(target, 'juliet-001 was not rendered before typing').toHaveCount(0);
  await combobox.press('j');
  await expect
    .poll(() => within(list, target), { message: 'typing j revealed juliet-001 inside the list' })
    .toBe(true);
  expect(await combobox.getAttribute('aria-activedescendant')).toBe(
    await target.getAttribute('id'),
  );
  expect(await panel.evaluate((element) => element.scrollTop), 'the panel stayed put').toBe(0);
});

test('typeahead that stays on a host scrolled out of the list brings it back', async ({ page }) => {
  const { combobox, list } = await openList(page);
  const target = option(list, 'juliet-001');
  await combobox.press('j');
  // Within the typeahead's half second: let the reveal settle, then scroll the list to the top.
  const shown = await list.evaluate(async (element) => {
    for (let at = 0; at < 8; at += 1) {
      await new Promise((next) => requestAnimationFrame(next));
    }
    element.scrollTop = 0;
    const row = element.querySelector('[data-value="juliet-001"]')?.getBoundingClientRect();
    return row !== undefined && row.top < element.getBoundingClientRect().bottom;
  });
  expect(shown).toBe(false);
  // "ju" still names juliet-001: the active option stays where it is.
  await combobox.press('u');
  await expect
    .poll(() => within(list, target), {
      message: 'a typed key that kept its host left it scrolled away',
    })
    .toBe(true);
  expect(await combobox.getAttribute('aria-activedescendant')).toBe(
    await target.getAttribute('id'),
  );
});

test('in a panel shorter than the list, End shows the last host in the panel too', async ({
  page,
}) => {
  const { combobox, list, panel } = await host(page, 230);
  await combobox.focus();
  await combobox.press('ArrowDown');
  await expect(combobox).toHaveAttribute('aria-expanded', 'true');
  const [listHeight, panelHeight] = [
    await list.evaluate((element) => element.clientHeight),
    await panel.evaluate((element) => element.clientHeight),
  ];
  expect(listHeight).toBeGreaterThan(panelHeight);
  await combobox.press('End');
  const last = option(list, 'juliet-100');
  await expect.poll(() => within(list, last)).toBe(true);
  await expect
    .poll(() => within(panel, last), {
      message: 'a short panel kept the list start and clipped the last host',
    })
    .toBe(true);
});

test('a windowed list keeps its offset when the panel is re-placed, and placement settles', async ({
  page,
}) => {
  const { list, panel } = await openList(page);
  const listId = (await list.getAttribute('id'))!;
  // In the page, frame by frame: let opening's reveal settle (it steers the list for a few
  // frames), scroll the list to its end until its last row has rendered there, then re-place
  // the panel by a resize, which lifts the panel's cap to measure it; Firefox and WebKit clamp
  // the grown list's offset there at once. Count the placements in the frames that follow: the
  // list's own scrolls, inside the overlay, must not re-place it.
  const result = await panel.evaluate(
    (element, id) =>
      new Promise<{ ended: boolean; before: number; after: number; placements: number }>((done) => {
        const region = document.getElementById(id)!;
        const frame = () => new Promise((next) => requestAnimationFrame(next));
        const lastInView = () => {
          const last = region.querySelector('[data-value="juliet-100"]');
          const box = last?.getBoundingClientRect();
          return box !== undefined && box.bottom <= region.getBoundingClientRect().bottom + 1;
        };
        void (async () => {
          for (let at = 0; at < 10; at += 1) await frame();
          for (let at = 0; at < 60 && !lastInView(); at += 1) {
            region.scrollTop = region.scrollHeight;
            await frame();
          }
          const ended = lastInView();
          const before = region.scrollTop;
          dispatchEvent(new Event('resize'));
          await frame();
          let placements = 0;
          const observer = new MutationObserver(() => (placements += 1));
          observer.observe(element, { attributeFilter: ['style'] });
          for (let at = 0; at < 6; at += 1) await frame();
          observer.disconnect();
          done({ ended, before, after: region.scrollTop, placements });
        })();
      }),
    listId,
  );
  expect(result.ended, 'the list reached its last host before re-placement').toBe(true);
  expect(result.after, 're-placement kept the list scrolled to its end').toBeGreaterThanOrEqual(
    result.before - 1,
  );
  expect(result.placements, 'scrolls inside the overlay re-placed it').toBe(0);
  expect(await within(list, option(list, 'juliet-100'))).toBe(true);
});

test('with no room left, both scroll and the active host is in view in each', async ({ page }) => {
  const { combobox, list, panel } = await openList(page);
  await panel
    .getByText('1,000 hosts in this account.')
    .locator('..')
    .evaluate((element) => ((element as HTMLElement).style.minBlockSize = '30rem'));
  // 6rem: the minimum the Select gives its windowed list.
  await expect
    .poll(() => list.evaluate((element) => element.clientHeight), {
      message: 'the windowed list kept its minimum height',
    })
    .toBeGreaterThanOrEqual(95);
  await combobox.press('End');
  const last = option(list, 'juliet-100');
  await expect
    .poll(() => within(list, last), { message: 'with no room, End revealed the host in the list' })
    .toBe(true);
  await expect
    .poll(() => within(panel, last), { message: 'with no room, the panel kept the host in view' })
    .toBe(true);
  // Scrolled down into the footer, a Page Down that stays on the last host brings it back.
  await panel.evaluate((element) => (element.scrollTop = element.scrollHeight));
  await expect.poll(() => within(panel, last)).toBe(false);
  await combobox.press('PageDown');
  await expect
    .poll(() => within(panel, last), {
      message: 'a clamped Page Down left the host clipped by the panel',
    })
    .toBe(true);
  await expect
    .poll(() => within(list, last), { message: 'the clamped Page Down lost the host in the list' })
    .toBe(true);
});

test('opening below a header that fills the panel reveals the list before its rows render', async ({
  page,
}) => {
  const { combobox, list, panel } = await host(page);
  // Closed, the panel's content is in the document; give the header all the room.
  await list.evaluate(
    (element) => ((element.previousElementSibling as HTMLElement).style.minBlockSize = '30rem'),
  );
  await combobox.focus();
  await combobox.press('ArrowDown');
  await expect(combobox).toHaveAttribute('aria-expanded', 'true');
  const first = option(list, 'alpha-001');
  await expect
    .poll(() => within(list, first), { message: 'opening revealed the first host in the list' })
    .toBe(true);
  await expect
    .poll(() => within(panel, first), {
      message: 'opening below a filling header kept the list in the panel',
    })
    .toBe(true);
});
