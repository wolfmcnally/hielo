import { expect, test, type Page } from '@playwright/test';

import { clickFocusesButtons, pressTab } from './fixtures';

// Navigation and detail views in a real browser: breadcrumbs collapsing with their region, the
// split panel by keyboard and pointer, the drawer staying non-modal, tabs and the expandable
// section. The example is the playground page `#/details`.

const frame = (page: Page) => page.locator('.details-frame');
const crumbs = (page: Page) => page.getByRole('navigation', { name: 'Breadcrumbs' });
const separator = (page: Page) => page.getByRole('separator', { name: 'Station details' });
const panel = (page: Page) => page.getByRole('region', { name: 'Station details' });
const setWidth = (page: Page, width: string) =>
  frame(page).evaluate((element, value) => {
    (element as HTMLElement).style.width = value;
  }, width);
const value = async (page: Page) => Number(await separator(page).getAttribute('aria-valuenow'));

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/#/details');
  await page.evaluate(() => localStorage.removeItem('hielo-playground-split-size'));
  await page.reload();
  await expect(panel(page)).toBeVisible();
});

test('breadcrumbs collapse with their region and the collapsed items stay reachable', async ({
  page,
}) => {
  const links = crumbs(page).locator('ol').first().getByRole('link');
  await expect(links).toHaveCount(5);
  await setWidth(page, '360px');
  const trigger = crumbs(page).getByRole('button', { name: 'Show path' });
  await expect(trigger).toBeVisible();
  await expect(crumbs(page).getByText('frost-ridge', { exact: true }).first()).toBeVisible();
  expect(
    await frame(page).evaluate((element) => element.scrollWidth > element.clientWidth),
    'the collapsed breadcrumbs still overflow their region sideways',
  ).toBe(false);
  await trigger.focus();
  await page.keyboard.press('Enter');
  const overflow = page.getByRole('dialog', { name: 'Show path' });
  await expect(overflow.getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(overflow.getByRole('link', { name: 'Network', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page
    .getByRole('dialog', { name: 'Show path' })
    .getByRole('link', { name: 'Network', exact: true })
    .click();
  await expect(page).toHaveURL(/#\/details\/network$/);
  // Focus on a link that a narrower region collapses moves to the overflow button.
  await setWidth(page, '');
  await expect(trigger).toBeHidden();
  await links.nth(3).focus();
  await setWidth(page, '300px');
  await expect(trigger).toBeFocused();
  await setWidth(page, '');
  await expect(links).toHaveCount(5);
});

test('key-value pairs reflow at the requested minimum without exceeding their cap', async ({
  page,
}) => {
  const pairs = panel(page).locator('dl.hielo-key-value-pairs');
  const countColumns = (layout: typeof pairs) =>
    layout.evaluate(
      (list) => new Set([...list.children].map((pair) => pair.getBoundingClientRect().left)).size,
    );

  // The initial panel fits two 9rem columns plus a gap, but does not fit two default columns.
  await expect.poll(() => countColumns(pairs)).toBe(2);
  await separator(page).focus();
  await page.keyboard.press('Home');
  await expect.poll(() => countColumns(pairs)).toBe(1);
  await page.keyboard.press('End');
  // A wide panel has room for more columns, but columns defaults to a cap of two.
  await expect.poll(() => countColumns(pairs)).toBe(2);
  const nested = panel(page).getByTestId('details-access');
  // This width fits two 9rem columns with a gap. The inner layout uses the default 14rem.
  await expect(nested).toHaveCSS('width', '320px');
  await expect.poll(() => countColumns(nested)).toBe(1);
});

test('per-label info is reachable by keyboard beside its own value', async ({ page }) => {
  const details = panel(page);
  const copy = page.getByRole('button', { name: 'Copy Station ID', exact: true });
  const pair = details.locator('dl.hielo-key-value-pairs > div').filter({ has: copy });
  const term = pair.locator('> dt');
  const trigger = term.getByRole('button', { name: 'About Station ID', exact: true });
  const label = await term.evaluate((dt) => dt.firstChild?.textContent?.trim());
  expect(label).toBe('Station ID');
  await expect(pair.locator('> dt + dd')).toContainText('wx:station:frost-ridge');
  await copy.focus();
  await pressTab(page, { shift: true });
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Enter');
  const info = details.getByRole('dialog', { name: 'Station ID', exact: true });
  await expect(info).toContainText('Use this ID to identify the station.');
  await expect(info.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(info).toBeHidden();
  await expect(trigger).toBeFocused();
  await pressTab(page);
  await expect(copy).toBeFocused();
});

test('a named key-value list keeps each titled group in one cell as its columns reflow', async ({
  page,
}) => {
  await panel(page).getByRole('tab', { name: 'Tags', exact: true }).click();
  // The visible heading's reference names the list ahead of its fallback label.
  const list = panel(page).getByRole('group', { name: 'Station tags', exact: true });
  await expect(list, 'the visible heading does not name the list').toBeVisible();
  // Firefox crashes evaluating through a role locator named by aria-labelledby, so measure by CSS.
  const named = page.locator('[aria-labelledby="station-tags-heading"]');
  const pairs = named.locator('> .hielo-key-value-pairs');
  const groups = pairs.locator('> .hielo-key-value-pairs__group');
  const headings = list.getByRole('heading');
  await expect(headings).toHaveCount(1);
  await expect(
    list.getByRole('heading', { name: 'Ownership', level: 4, exact: true }),
  ).toBeVisible();
  await expect(groups).toHaveCount(2);
  const untitled = groups.nth(1).locator('> dl');
  await expect(untitled.locator('dt')).toHaveText('Retention');
  await expect(untitled.locator('dd')).toContainText('90 days');
  const columns = () =>
    pairs.evaluate(
      (dl) => new Set([...dl.children].map((cell) => cell.getBoundingClientRect().left)).size,
    );
  const box = async (text: string) => (await list.getByText(text, { exact: true }).boundingBox())!;
  const stacked = async () => {
    const [title, team, cost] = [
      await box('Ownership'),
      await box('Team'),
      await box('Cost centre'),
    ];
    return team.x === title.x && cost.x === title.x && team.y > title.y && cost.y > team.y;
  };
  // The initial panel fits two 9rem tracks, where the default minimum fits one.
  await expect.poll(columns, { message: 'the list did not use two 9rem tracks' }).toBe(2);
  expect(await stacked(), 'the group members left their one cell').toBe(true);
  await separator(page).focus();
  await page.keyboard.press('Home');
  await expect.poll(columns, { message: 'the list did not narrow to one track' }).toBe(1);
  expect(await stacked(), 'the group members left their one cell when narrow').toBe(true);

  const copyEnvironment = list.getByRole('button', { name: 'Copy Environment', exact: true });
  const copyCost = list.getByRole('button', { name: 'Copy Cost centre', exact: true });
  const copyRetention = list.getByRole('button', { name: 'Copy Retention', exact: true });
  await copyEnvironment.focus();
  await pressTab(page);
  await expect(copyCost).toBeFocused();
  await pressTab(page);
  await expect(copyRetention).toBeFocused();
  await pressTab(page, { shift: true });
  await expect(copyCost).toBeFocused();
});

test('split panel header content keeps its name and the built-in close control', async ({
  page,
}) => {
  const details = panel(page);
  await expect(
    details.getByRole('heading', { name: 'Station details', exact: true }),
  ).toBeVisible();
  await expect(separator(page)).toHaveAccessibleName('Station details');
  await expect(details.getByText('north-bay', { exact: true }).first()).toBeVisible();
  await expect(details.getByText('Configuration for frost-ridge')).toBeVisible();

  const guidance = details.getByRole('button', { name: 'Panel guidance', exact: true });
  await guidance.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('complementary', { name: 'Help' });
  await expect(drawer).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(guidance).toBeFocused();
  await details.getByRole('button', { name: 'Close', exact: true }).click();
  const reopen = page.getByRole('button', { name: 'Open panel', exact: true });
  await expect(reopen).toBeFocused();
  await expect(guidance).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(details).toBeFocused();
  await expect(guidance).toBeVisible();
});

test('the split panel resizes and collapses by keyboard and remembers its size', async ({
  page,
}) => {
  await separator(page).focus();
  const start = await value(page);
  await page.keyboard.press('ArrowLeft');
  expect(await value(page), 'Left Arrow did not widen the inline-end panel').toBe(start + 10);
  await page.keyboard.press('End');
  const max = Number(await separator(page).getAttribute('aria-valuemax'));
  expect(await value(page)).toBe(max);
  await page.keyboard.press('Home');
  expect(await value(page)).toBe(200);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  const reopen = page.getByRole('button', { name: 'Open panel' });
  await expect(reopen).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel(page)).toBeFocused();
  expect(await value(page), 'the size was not remembered across collapse').toBe(210);
  await page.reload();
  expect(await value(page), 'the application did not remember the size across reload').toBe(210);
  await frame(page).evaluate((element) => element.setAttribute('dir', 'rtl'));
  await separator(page).focus();
  await page.keyboard.press('ArrowRight');
  expect(await value(page), 'Right Arrow did not widen the RTL panel').toBe(220);
  // The close button hands focus to the open button.
  await panel(page).getByRole('button', { name: 'Close' }).click();
  await expect(reopen).toBeFocused();
});

test('the details host keeps two panels and their preferences independent', async ({ page }) => {
  await page.goto('/?auto-stack#/details');
  const handle = separator(page);
  const details = panel(page);
  const guidance = details.getByRole('button', { name: 'Panel guidance' });
  const drawer = page.getByRole('complementary', { name: 'Help' });
  const helpPlacement = page.getByRole('checkbox', { name: 'Put help at the inline start' });
  const saved = () =>
    page.evaluate(() => [
      localStorage.getItem('hielo-playground-split-size'),
      localStorage.getItem('hielo-playground-split-placement'),
      localStorage.getItem('hielo-playground-help-placement'),
    ]);
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  await handle.focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(saved).toEqual(['370', 'inline-end', 'end']);
  await helpPlacement.check();
  await expect.poll(saved).toEqual(['370', 'inline-end', 'start']);

  await guidance.focus();
  await page.keyboard.press('Enter');
  await expect(drawer).toBeFocused();
  await expect(details).toBeVisible();
  expect((await drawer.boundingBox())!.x).toBe(0);
  await page.setViewportSize({ width: 500, height: 800 });
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(drawer).toHaveCSS('position', 'static');
  await expect(drawer).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(guidance).toBeFocused();

  await handle.focus();
  await page.keyboard.press('ArrowUp');
  expect(await value(page)).toBe(380);
  expect(await saved()).toEqual(['370', 'inline-end', 'start']);
  await page.reload();
  await expect(drawer).toHaveCount(0);
  await expect(helpPlacement).toBeChecked();
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  expect(await value(page)).toBe(370);

  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  expect(await value(page)).toBe(370);
  await guidance.focus();
  await page.keyboard.press('Enter');
  await expect(drawer).toBeFocused();
  expect((await drawer.boundingBox())!.x).toBe(0);
});

test('the host can stack the panel temporarily without saving a new preferred size', async ({
  page,
}) => {
  const sizeKeys = ['hielo-playground-split-size', 'hielo-playground-split-stacked-height'];
  const placementKey = 'hielo-playground-split-placement';
  const keys = [...sizeKeys, placementKey];
  await page.addInitScript((keys) => {
    const writes: string[][] = [];
    Object.assign(window, { splitWrites: writes });
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name: string, value: string) {
      if (keys.includes(name)) writes.push([name, value]);
      return setItem.call(this, name, value);
    };
  }, keys);
  await page.goto('/?auto-stack#/details');

  const handle = separator(page);
  const details = panel(page);
  const placement = page.getByRole('checkbox', { name: 'Stack the details panel' });
  const writes = () =>
    page.evaluate(() => (window as unknown as { splitWrites: string[][] }).splitWrites);
  const owner = () => page.evaluate((keys) => keys.map((key) => localStorage.getItem(key)), keys);

  await placement.check();
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  await handle.press('ArrowDown');
  await expect.poll(owner).toEqual(['360', '350', 'block-end']);
  await placement.uncheck();
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  await handle.press('ArrowLeft');
  await expect.poll(owner).toEqual(['370', '350', 'inline-end']);
  const baselineWrites = await writes();

  await setWidth(page, '520px');
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(details).toBeVisible();
  await expect(handle).toBeFocused();
  await page.keyboard.press('ArrowUp');
  expect(await value(page)).toBe(380);
  await handle.scrollIntoViewIfNeeded();
  const box = (await handle.boundingBox())!;
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 30, box.y + box.height / 2 - 20);
  await page.mouse.up();
  expect(await value(page)).toBe(400);
  expect(await writes()).toEqual(baselineWrites);
  expect(await owner()).toEqual(['370', '350', 'inline-end']);

  const inlineValues = await handle.evaluate(
    (element) =>
      new Promise<string[]>((resolve) => {
        const values: string[] = [];
        const observer = new MutationObserver(() => {
          if (element.getAttribute('aria-orientation') !== 'vertical') return;
          values.push(
            `${element.getAttribute('aria-valuenow')}/${element.getAttribute('aria-valuemax')}`,
          );
          if (values.length === 1) {
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                observer.disconnect();
                resolve(values);
              }),
            );
          }
        });
        observer.observe(element, {
          attributeFilter: ['aria-orientation', 'aria-valuenow', 'aria-valuemax'],
        });
        (element.closest('.details-frame') as HTMLElement).style.width = '760px';
      }),
  );
  expect([...new Set(inlineValues)], 'inline bounds changed while leaving the stack').toEqual([
    '370/512',
  ]);
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  await expect(handle).toBeFocused();
  expect(await value(page)).toBe(370);
  await setWidth(page, '');

  await page.setViewportSize({ width: 500, height: 800 });
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  expect(await value(page)).toBe(400);
  await page.reload();
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  expect(await value(page)).toBe(370);
  expect(await owner()).toEqual(['370', '350', 'inline-end']);

  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  expect(await value(page)).toBe(370);
  await placement.check();
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  await expect(handle).toHaveAttribute('aria-valuenow', '350');
});

test('a stacked split panel resizes vertically and restores its saved placement and size', async ({
  page,
}) => {
  const placement = page.getByRole('checkbox', { name: 'Stack the details panel' });
  const handle = separator(page);
  const details = panel(page);
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  await handle.press('ArrowLeft');
  await expect(handle).toHaveAttribute('aria-valuenow', '370');
  await placement.check();
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  const main = page.locator('.hielo-split-panel__main');
  const initial = await value(page);
  // Firefox reports a box at a fractional offset a few hundred-thousandths of a pixel short.
  expect((await details.boundingBox())!.height).toBeCloseTo(initial, 2);
  expect((await details.boundingBox())!.y).toBeGreaterThan((await main.boundingBox())!.y);

  await handle.focus();
  await page.keyboard.press('ArrowLeft');
  expect(await value(page)).toBe(initial);
  await page.keyboard.press('ArrowUp');
  expect(await value(page)).toBe(initial + 10);
  await page.keyboard.press('ArrowDown');
  expect(await value(page)).toBe(initial);
  await handle.scrollIntoViewIfNeeded();
  const box = (await handle.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 30, y - 20, { steps: 3 });
  await page.mouse.up();
  expect(await value(page)).toBe(initial + 20);
  expect((await details.boundingBox())!.height).toBeCloseTo(initial + 20, 2);

  await handle.focus();
  await page.keyboard.press('Enter');
  const reopen = page.getByRole('button', { name: 'Open panel' });
  await expect(reopen).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(details).toBeFocused();
  expect(await value(page)).toBe(initial + 20);

  await placement.uncheck();
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  expect(await value(page), 'the stacked resize changed the preferred inline width').toBe(370);
  await placement.check();
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  expect(await value(page)).toBe(initial + 20);

  await page.reload();
  await expect(placement).toBeChecked();
  await expect(handle).toHaveAttribute('aria-orientation', 'horizontal');
  expect(await value(page)).toBe(initial + 20);
  await placement.uncheck();
  await expect(handle).toHaveAttribute('aria-orientation', 'vertical');
  expect(await value(page)).toBe(370);
});

test('the split panel follows the pointer and gives way to a narrow region', async ({ page }) => {
  const box = (await separator(page).boundingBox())!;
  const start = await value(page);
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 50, box.y + 40, { steps: 5 });
  await page.mouse.up();
  expect(await value(page)).toBe(start + 50);
  const requested = await value(page);
  await setWidth(page, '600px');
  await expect.poll(() => value(page)).toBeLessThan(requested);
  const attribute = async (name: string) => Number(await separator(page).getAttribute(name));
  const min = await attribute('aria-valuemin');
  const max = await attribute('aria-valuemax');
  const now = await attribute('aria-valuenow');
  expect(min <= now && now <= max, 'the range or value is invalid').toBe(true);
  const width = (await panel(page).boundingBox())!.width;
  expect(Math.round(width)).toBe(now);
  const main = (await page.locator('.hielo-split-panel__main').boundingBox())!.width;
  expect(main, 'the main region lost its minimum').toBeGreaterThanOrEqual(239);
  await separator(page).focus();
  await page.keyboard.press('End');
  const clampedBox = (await separator(page).boundingBox())!;
  await page.mouse.move(clampedBox.x + clampedBox.width / 2, clampedBox.y + 40);
  await page.mouse.down();
  await page.mouse.move(clampedBox.x + clampedBox.width / 2 - 40, clampedBox.y + 40);
  await page.mouse.up();
  expect(await value(page)).toBe(max);
  await setWidth(page, '');
  await expect
    .poll(() => value(page), { message: 'the requested size was not restored' })
    .toBe(requested);
  // At a fractional width the largest panel still fits its bounds and the main region's minimum.
  const fullMax = await attribute('aria-valuemax');
  await setWidth(page, '600.5px');
  // The new bounds arrive with the region's next measurement; End before that uses the old ones.
  await expect.poll(() => attribute('aria-valuemax')).not.toBe(fullMax);
  await separator(page).focus();
  await page.keyboard.press('End');
  expect(
    (await value(page)) <= Number(await separator(page).getAttribute('aria-valuemax')),
    'the value left its bounds',
  ).toBe(true);
  const fractionalMain = (await page.locator('.hielo-split-panel__main').boundingBox())!.width;
  expect(fractionalMain, 'the panel took the main region minimum').toBeGreaterThanOrEqual(240);
});

test('closing the split panel mid-drag leaves the next drag working', async ({ page }) => {
  await separator(page).focus();
  let box = (await separator(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 20, box.y + 40);
  await page.keyboard.press('Enter');
  await page.mouse.move(10, 10);
  await page.mouse.up();
  await page.getByRole('button', { name: 'Open panel' }).click();
  const start = await value(page);
  box = (await separator(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 40);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 30, box.y + 40, { steps: 3 });
  await page.mouse.up();
  expect(await value(page), 'a drag cut short by closing blocked the next one').toBe(start + 30);
});

test('drawer placement follows inline direction and remains in flow on narrow screens', async ({
  page,
}) => {
  const opener = page.getByRole('button', { name: 'Help', exact: true });
  const drawer = page.getByRole('complementary', { name: 'Help' });
  const placement = page.getByRole('checkbox', { name: 'Put help at the inline start' });
  const edges = () =>
    drawer.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        left: bounds.left,
        right: innerWidth - bounds.right,
        borders: [style.borderLeftWidth, style.borderRightWidth],
      };
    });

  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(drawer).toBeFocused();
  expect(await edges()).toEqual({ left: 840, right: 0, borders: ['1px', '0px'] });
  await placement.evaluate((control: HTMLElement) => control.click());
  expect(await edges()).toEqual({ left: 0, right: 840, borders: ['0px', '1px'] });
  await expect(drawer).toBeFocused();
  await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  expect(await edges()).toEqual({ left: 840, right: 0, borders: ['1px', '0px'] });
  await placement.evaluate((control: HTMLElement) => control.click());
  expect(await edges()).toEqual({ left: 0, right: 840, borders: ['0px', '1px'] });
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();

  await placement.check();
  await page.setViewportSize({ width: 400, height: 800 });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(drawer).toBeFocused();
  await expect(drawer).toHaveCSS('position', 'static');
  await expect(drawer).toHaveCSS('border-inline-start-width', '0px');
  await expect(drawer).toHaveCSS('border-inline-end-width', '0px');
  await expect(drawer).toHaveCSS('border-block-start-width', '1px');
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('a drawer clears page chrome and keeps the end of its body and footer reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto('/?drawer-chrome&drawer-close=footer#/details');
  await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  const opener = page.getByRole('button', { name: 'Help', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');

  const chrome = page.locator('.help-page-chrome');
  const drawer = page.getByRole('region', { name: 'Panel guidance' });
  const body = drawer.locator('.hielo-drawer__body');
  const footer = drawer.locator('.hielo-drawer__footer');
  await expect(drawer).toBeFocused();
  const chromeBottom = await chrome.evaluate((element) => element.getBoundingClientRect().bottom);
  const drawerBox = (await drawer.boundingBox())!;
  expect(drawerBox.y).toBe(chromeBottom);
  expect(drawerBox.x).toBe(0); // Logical end is left in RTL.
  expect(drawerBox.y + drawerBox.height).toBe(600);
  expect(
    await body.evaluate((element) => {
      const panel = element.parentElement!;
      const left = panel.getBoundingClientRect().left + panel.clientLeft;
      const bounds = element.getBoundingClientRect();
      return (
        Math.abs(bounds.left - left) < 1 && Math.abs(bounds.right - left - panel.clientWidth) < 1
      );
    }),
  ).toBe(true);
  await expect(footer).toHaveCSS('position', 'sticky');

  await page.setViewportSize({ width: 900, height: 340 });
  await expect(footer).toHaveCSS('position', 'static');
  const shortBox = (await drawer.boundingBox())!;
  expect(shortBox.y).toBe(chromeBottom);
  expect(shortBox.y + shortBox.height).toBe(340);
  await expect
    .poll(() => drawer.evaluate((element) => element.scrollHeight - element.clientHeight))
    .toBeGreaterThan(0);
  const learnMore = drawer.getByRole('button', { name: 'Learn more' });
  await pressTab(page);
  await expect(learnMore).toBeFocused();
  await expect(learnMore).toBeInViewport();
  await expect.poll(() => drawer.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await pressTab(page);
  const close = footer.getByRole('button', { name: 'Close' });
  await expect(close).toBeFocused();
  await expect(close).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(drawer).toHaveCount(0);
  await expect(opener).toBeFocused();
});

for (const edge of ['top', 'bottom'] as const) {
  test(`a ${edge} modal drawer fits below page chrome with its close control reachable`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 340 });
    await page.goto(
      `/?drawer-chrome&drawer-close=footer&drawer-backdrop=modal&drawer-edge=${edge}#/details`,
    );
    const opener = page.getByRole('button', { name: 'Help', exact: true });
    await opener.focus();
    await page.keyboard.press('Enter');

    const drawer = page.getByRole('dialog', { name: 'Panel guidance' });
    const chrome = page.locator('.help-page-chrome');
    const chromeBottom = await chrome.evaluate((element) => element.getBoundingClientRect().bottom);
    await expect(drawer).toBeVisible();
    const box = (await drawer.boundingBox())!;
    expect(box.y).toBe(chromeBottom);
    expect(box.y + box.height).toBe(340);
    await expect(drawer.locator('.hielo-drawer__footer')).toHaveCSS('position', 'static');
    const close = drawer.getByRole('button', { name: 'Close' });
    await close.click();
    await expect(drawer).toHaveCount(0);
    await expect(opener).toBeFocused();
  });
}

test('the default drawer leaves the page interactive', async ({ page }) => {
  const inertBefore = await page.locator('[inert]').count();
  const help = page.getByRole('button', { name: 'Help' });
  await help.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('complementary', { name: 'Help' });
  await expect(drawer).toBeFocused();
  expect(await page.locator('[inert]').count(), 'opening the drawer made something inert').toBe(
    inertBefore,
  );
  // The page stays usable, and Escape outside the drawer leaves it open.
  await page.getByRole('button', { name: 'coastal-mast' }).click();
  await expect(panel(page).getByText('wx:station:coastal-mast')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeVisible();
  // Tab leaves the drawer: focus is never trapped.
  await drawer.getByRole('button', { name: 'Learn more' }).focus();
  await pressTab(page);
  expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(false);
  // Escape inside closes it and focus returns to the opener.
  await drawer.getByRole('button', { name: 'Learn more' }).focus();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(help).toBeFocused();
});

test('drawer loading keeps dismissal available and exposes a keyboard retry', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?drawer-loading&drawer-close=footer#/details');
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);

  const opener = page.getByRole('button', { name: 'Help', exact: true });
  const drawer = page.getByRole('region', { name: 'Panel guidance' });
  const heading = drawer.getByRole('heading', { name: 'Help' });
  const status = drawer.getByRole('status');
  const close = drawer.getByRole('button', { name: 'Close', exact: true });
  const learn = drawer.getByRole('button', { name: 'Learn more' });

  await opener.press('Enter');
  await expect(status).toBeEmpty();
  await learn.press('Enter');
  await expect(status).toHaveText('Loading');
  await expect(heading).toBeVisible();
  await expect(close).toBeEnabled();
  await close.press('Enter');
  await expect(drawer).toHaveCount(0);
  await expect(opener).toBeFocused();

  await page.clock.fastForward(1800);
  await opener.press('Enter');
  await expect(status).toBeEmpty();
  await status.evaluate((region) => region.setAttribute('data-loading-witness', ''));
  await learn.press('Enter');
  await expect(status).toHaveText('Loading');
  await page.clock.fastForward(1800);
  await expect(status).toHaveText("Couldn't load. Retry is available.");

  const retry = drawer.getByRole('button', { name: 'Retry', exact: true });
  await expect(retry).toBeFocused();
  await retry.press('Enter');
  await expect(status).toHaveText('Loading');
  await expect(retry).toBeFocused();
  await expect(close).toBeEnabled();
  await page.clock.fastForward(1800);
  await expect(status).toHaveText('Select a station to see its details beside the list.');
  await expect(status).toHaveAttribute('data-loading-witness', '');
  await expect(heading).toBeVisible();
  await expect(learn).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('the dim backdrop still lets outside pointer and keyboard input reach the page', async ({
  page,
}) => {
  await page.goto('/?drawer-backdrop=dim#/details');
  const outside = page.getByRole('checkbox', { name: 'Put help at the inline start' });
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  const drawer = page.getByRole('complementary', { name: 'Help' });
  await expect(drawer).toBeFocused();
  await expect(page.locator('.hielo-drawer__backdrop')).toBeVisible();
  await outside.click();
  await expect(outside).toBeChecked();
  if (!clickFocusesButtons(page)) await outside.focus();
  await page.keyboard.press('Space');
  await expect(outside).not.toBeChecked();
  await expect(drawer).toBeVisible();
});

test('the modal backdrop blocks outside input until the drawer closes', async ({ page }) => {
  await page.goto('/?drawer-backdrop=modal#/details');
  const opener = page.getByRole('button', { name: 'Help', exact: true });
  const outside = page
    .locator('label', { hasText: 'Put help at the inline start' })
    .locator('input');
  const box = (await outside.boundingBox())!;
  await expect(outside).not.toBeChecked();
  await opener.click();

  const drawer = page.getByRole('dialog', { name: 'Help' });
  const close = drawer.getByRole('button', { name: 'Close', exact: true });
  await expect(close).toBeFocused();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(outside).not.toBeChecked();
  await expect(drawer).toBeVisible();

  await close.focus();
  await outside.evaluate((element) => (element as HTMLInputElement).focus());
  await expect(close).toBeFocused();
  await pressTab(page);
  await expect(drawer.getByRole('button', { name: 'Close station details' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
  await outside.click();
  await expect(outside).toBeChecked();
});

for (const { backdrop, role } of [
  { backdrop: 'dim', role: 'region' },
  { backdrop: 'modal', role: 'dialog' },
] as const) {
  test(
    'a named ' + role + ' drawer has one keyboard-reachable footer close control',
    async ({ page }) => {
      await page.goto('/?drawer-close=footer&drawer-backdrop=' + backdrop + '#/details');
      const opener = page.getByRole('button', { name: 'Help', exact: true });
      await opener.click();

      const drawer = page.getByRole(role, { name: 'Panel guidance', exact: true });
      await expect(drawer).toBeVisible();
      await expect(drawer.getByRole('heading', { name: 'Help', exact: true })).toBeVisible();
      const close = drawer.getByRole('button', { name: 'Close', exact: true });
      await expect(close).toHaveCount(1);
      await expect(drawer.locator('.hielo-drawer__footer').getByRole('button')).toHaveText('Close');
      await drawer.getByRole('button', { name: 'Learn more' }).focus();
      await pressTab(page);
      await expect(close).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(drawer).toHaveCount(0);
      await expect(opener).toBeFocused();

      await page.keyboard.press('Enter');
      await expect(drawer).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(drawer).toHaveCount(0);
      await expect(opener).toBeFocused();
    },
  );
}

test('closing the drawer with its opener removed restores or preserves focus', async ({ page }) => {
  const help = page.getByRole('button', { name: 'Help', exact: true });
  const guidance = panel(page).getByRole('button', { name: 'Panel guidance', exact: true });
  const drawer = page.getByRole('complementary', { name: 'Help' });
  const closeDetails = drawer.getByRole('button', { name: 'Close station details' });
  const stackDetails = page.getByRole('checkbox', { name: 'Stack the details panel' });

  async function openGuidance() {
    await guidance.focus();
    await expect(guidance).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(drawer).toBeFocused();
  }

  await openGuidance();
  await closeDetails.focus();
  await page.keyboard.press('Enter');
  await expect(drawer).toHaveCount(0);
  await expect(guidance).toHaveCount(0);
  await expect(help).toBeFocused();

  await page.getByRole('button', { name: 'Open panel', exact: true }).click();
  await openGuidance();
  await stackDetails.focus();
  await expect(stackDetails).toBeFocused();
  // Invoke the application action without a pointer taking focus from the checkbox.
  await closeDetails.evaluate((button: HTMLButtonElement) => button.click());
  await expect(drawer).toHaveCount(0);
  await expect(guidance).toHaveCount(0);
  await expect(stackDetails).toBeFocused();
});

test('on a narrow screen the drawer hides no control of the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await page.getByRole('button', { name: 'Help' }).click();
  const drawer = page.getByRole('complementary', { name: 'Help' });
  await expect(drawer).toBeFocused();
  // Shift+Tab from the drawer reaches the page's last control, which is visible and works.
  await drawer.getByRole('button', { name: 'Close', exact: true }).focus();
  await pressTab(page, { shift: true });
  const outside = page.locator(':focus');
  await expect(outside).toBeInViewport();
  expect(await drawer.evaluate((element) => element.contains(document.activeElement))).toBe(false);
  const covered = await outside.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return !(hit && element.contains(hit));
  });
  expect(covered, 'the drawer covers the focused control').toBe(false);
});

test('fitted Tabs keep the controls reachable while the active panel scrolls', async ({ page }) => {
  await page.goto('/#/primitives/selection');
  const fitted = page.getByTestId('fitted-tabs-host');
  const summary = fitted.getByRole('tab', { name: 'Summary' });
  const activity = fitted.getByRole('tab', { name: 'Activity' });
  const action = fitted.getByRole('button', { name: 'Refresh' });
  const activePanel = fitted.getByRole('tabpanel');
  const setHostSize = (host: typeof fitted, size: { inlineSize?: string; blockSize?: string }) =>
    host.evaluate((element, size) => {
      Object.assign((element as HTMLElement).style, size);
    }, size);
  const snapshot = () =>
    fitted.evaluate((host) => {
      const root = host.firstElementChild!;
      const list = root.querySelector('[role="tablist"]')!;
      const action = root.querySelector('.hielo-tabs__actions button')!;
      const panel = root.querySelector('[role="tabpanel"]:not([hidden])')!;
      const box = (element: Element) => element.getBoundingClientRect().toJSON() as DOMRect;
      const scrollRange = (element: Element) => element.scrollHeight - element.clientHeight;
      return {
        host: box(host),
        list: box(list),
        action: box(action),
        panel: box(panel),
        scroll: { host: scrollRange(host), root: scrollRange(root), panel: scrollRange(panel) },
        scrollTop: panel.scrollTop,
      };
    });

  await summary.click();
  const wide = await snapshot();
  expect(
    wide.action.top < wide.list.bottom && wide.action.bottom > wide.list.top,
    'The fitted action left the wide tab list row.',
  ).toBe(true);
  expect(
    Math.abs(wide.host.bottom - wide.panel.bottom),
    'The short fitted panel left unused space below it.',
  ).toBeLessThan(1);

  await setHostSize(fitted, { inlineSize: '160px' });
  await summary.focus();
  await page.keyboard.press('ArrowRight');
  await expect(activity, 'ArrowRight did not move fitted tab focus to Activity.').toBeFocused();
  await expect(summary, 'Arrow focus changed the fitted manual selection.').toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.keyboard.press('Enter');
  await expect(activity, 'Enter did not activate the focused fitted tab.').toHaveAttribute(
    'aria-selected',
    'true',
  );
  await pressTab(page);
  await expect(action, 'Tab from the fitted list skipped the action.').toBeFocused();
  await pressTab(page);
  await expect(activePanel, 'Tab from the fitted action skipped the active panel.').toBeFocused();

  const narrow = await snapshot();
  const insideWidth = ({ left, right }: DOMRect) =>
    left >= narrow.host.left - 1 && right <= narrow.host.right + 1;
  expect(
    insideWidth(narrow.list) &&
      insideWidth(narrow.action) &&
      narrow.list.top >= narrow.host.top - 1 &&
      narrow.action.top >= narrow.list.bottom - 1 &&
      narrow.action.bottom <= narrow.panel.top + 1,
    'The narrow fitted action did not wrap inside the host between the tabs and panel.',
  ).toBe(true);
  expect(
    narrow.panel.height > 1 &&
      narrow.panel.bottom <= narrow.host.bottom + 1 &&
      narrow.scroll.panel > 0,
    'The long fitted panel lacked a usable overflow area inside the host.',
  ).toBe(true);
  expect(
    { host: narrow.scroll.host, root: narrow.scroll.root },
    'Vertical overflow escaped the fitted panel.',
  ).toEqual({ host: 0, root: 0 });

  await page.keyboard.press('End');
  await expect
    .poll(async () => (await snapshot()).scrollTop, 'The focused fitted panel did not scroll.')
    .toBeGreaterThan(narrow.scrollTop);
  const scrolled = await snapshot();
  expect(
    Math.max(
      Math.abs(scrolled.host.top - narrow.host.top),
      Math.abs(scrolled.list.top - narrow.list.top),
      Math.abs(scrolled.action.top - narrow.action.top),
    ),
    'Scrolling the fitted panel moved its host or controls.',
  ).toBeLessThan(1);

  const defaultHost = page.getByTestId('default-tabs-host');
  await defaultHost.getByRole('tab', { name: 'Betatab' }).click();
  await setHostSize(defaultHost, { blockSize: '16rem' });
  const normal = await defaultHost.evaluate((host) => {
    const panel = host.querySelector('[role="tabpanel"]:not([hidden])')!;
    return {
      extendsPastHost: panel.getBoundingClientRect().bottom > host.getBoundingClientRect().bottom,
      panelScrollRange: panel.scrollHeight - panel.clientHeight,
    };
  });
  expect(normal, 'Default Tabs stopped growing in document flow.').toEqual({
    extendsPastHost: true,
    panelScrollRange: 0,
  });
});

test('Tabs follow physical arrow directions in an inherited RTL layout', async ({ page }) => {
  await page.goto('/#/primitives/selection');
  await page.evaluate(() => (document.documentElement.dir = 'rtl'));
  const list = page.getByTestId('default-tabs-host').getByRole('tablist');
  const first = list.getByRole('tab', { name: 'Alphatab' });
  const middle = list.getByRole('tab', { name: 'Betatab' });
  const last = list.getByRole('tab', { name: 'Summary' });
  await expect(list).toHaveCSS('direction', 'rtl');
  await expect(list.getByRole('tab', { disabled: false })).toHaveCount(3);
  const boxes = await list.getByRole('tab').evaluateAll((tabs) =>
    tabs.map((tab) => {
      const { left, top } = tab.getBoundingClientRect();
      return { left, top };
    }),
  );
  const [firstBox, middleBox, lastBox] = boxes;
  expect(firstBox!.top).toBe(middleBox!.top);
  expect(lastBox!.top).toBe(middleBox!.top);
  expect(lastBox!.left).toBeLessThan(middleBox!.left);
  expect(firstBox!.left).toBeGreaterThan(middleBox!.left);

  await middle.click();
  await expect(middle).toBeFocused();
  await expect(middle).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowLeft');
  await expect(
    list.getByRole('tab', { selected: true }).and(list.locator(':focus')),
    'ArrowLeft should focus and select the tab actually left of Betatab',
  ).toHaveText('Summary');

  await middle.click();
  await page.keyboard.press('ArrowRight');
  await expect(first, 'ArrowRight should focus the tab actually right of Betatab').toBeFocused();
  await expect(first).toHaveAttribute('aria-selected', 'true');

  await page.keyboard.press('End');
  await expect(last).toBeFocused();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Home');
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute('aria-selected', 'true');
});

test('tabs are one stop that skips the disabled tab, and the section keeps its content', async ({
  page,
}) => {
  const tablist = panel(page).getByRole('tablist', { name: 'Station' });
  const tab = (name: string) => tablist.getByRole('tab', { name });
  await tab('Tags').click();
  // A click on the disabled tab neither shows it nor takes the list's tab stop.
  await tab('Metrics').click({ force: true });
  await expect(tab('Tags')).toHaveAttribute('aria-selected', 'true');
  // Tab from the control before the list enters it on the selected tab.
  await panel(page).getByRole('button', { name: 'Close' }).focus();
  await pressTab(page);
  await expect(tab('Tags')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(tab('Overview')).toBeFocused();
  await expect(tab('Overview')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowRight');
  await expect(tab('Tags'), 'the disabled tab was not skipped').toBeFocused();
  await expect(
    panel(page)
      .getByRole('tabpanel', { name: 'Tags', exact: true })
      .getByText('Ownership', { exact: true }),
  ).toBeVisible();

  const notes = panel(page).getByRole('button', { name: 'Notes (frost-ridge)', exact: true });
  await expect(notes).toHaveText('Notes');
  const input = panel(page).getByRole('textbox', { name: 'Note' });
  await notes.focus();
  await page.keyboard.press('Enter');
  await input.fill('keep me');
  await notes.focus();
  await page.keyboard.press('Space');
  await expect(input).toBeHidden();
  await expect(notes).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(input, 'reopening lost the field state').toHaveValue('keep me');
});

test('the tabs action shares the tab list row and wraps beneath the tabs when they no longer fit', async ({
  page,
}) => {
  const tablist = panel(page).getByRole('tablist', { name: 'Station', exact: true });
  const tab = (name: string) => tablist.getByRole('tab', { name, exact: true });
  const action = panel(page)
    .locator('.hielo-tabs')
    .getByRole('button', { name: 'Refresh', exact: true });
  const root = panel(page).locator('.hielo-tabs');
  const box = async (locator: typeof root) => (await locator.boundingBox())!;
  const list = await box(tablist);
  const wide = await box(action);
  const rootBox = await box(root);
  expect(wide.y, 'the action is not on the tab list row').toBeLessThan(list.y + list.height);
  expect(wide.y + wide.height).toBeGreaterThan(list.y);
  expect(
    rootBox.x + rootBox.width - (wide.x + wide.width),
    'the action is not at the row end',
  ).toBeLessThan(1);

  await tab('Overview').focus();
  await pressTab(page);
  await expect(action, 'Tab from the selected tab skipped the action').toBeFocused();
  await pressTab(page);
  await expect(panel(page).getByRole('tabpanel', { name: 'Overview', exact: true })).toBeFocused();

  // Narrow the tabs until neither the tab list nor the action fits beside the other.
  await root.evaluate((element) => {
    (element as HTMLElement).style.width = '150px';
  });
  await expect
    .poll(async () => (await box(action)).y, 'the action did not wrap beneath the tabs')
    .toBeGreaterThanOrEqual((await box(tablist)).y + (await box(tablist)).height - 1);
  expect((await box(tablist)).height, 'the tabs did not wrap').toBeGreaterThan(list.height * 1.5);
  const narrowRoot = await box(root);
  const inside = (b: { x: number; width: number }) =>
    b.x >= narrowRoot.x - 1 && b.x + b.width <= narrowRoot.x + narrowRoot.width + 1;
  const narrowAction = await box(action);
  expect(inside(narrowAction), 'the action overflows the tabs').toBe(true);
  expect(
    narrowRoot.x + narrowRoot.width - (narrowAction.x + narrowAction.width),
    'the wrapped action left the row end',
  ).toBeLessThan(1);
  for (const name of ['Overview', 'Metrics', 'Tags']) {
    const t = await box(tab(name));
    expect(inside(t), `${name} overflows the tabs`).toBe(true);
    expect(t.y + t.height, `${name} paints under the action`).toBeLessThanOrEqual(
      narrowAction.y + 1,
    );
  }
  // A wrapped tab is still reached and shown from the keyboard.
  await tab('Overview').focus();
  await page.keyboard.press('End');
  await expect(tab('Tags')).toBeFocused();
  await expect(tab('Tags')).toHaveAttribute('aria-selected', 'true');
});

test('expandable section accessories follow disclosure tab order', async ({ page }) => {
  const frame = page.getByTestId('rules-frame');
  const rules = frame.getByRole('button', { name: 'Retention rules', exact: true });
  const heading = frame.getByRole('heading', { level: 3 });
  const info = frame.getByRole('button', { name: 'Learn more', exact: true });
  const reset = frame.getByRole('button', { name: 'Reset', exact: true });
  const add = frame.getByRole('button', { name: 'Add rule', exact: true });
  const field = frame.getByRole('textbox', { name: 'Rule name', exact: true });
  await expect(rules).toHaveAccessibleDescription('Older readings are deleted by these rules.');

  await expect(heading).toContainText('(0)');
  await expect(heading.getByRole('button')).toHaveCount(1);

  await rules.focus();
  await pressTab(page);
  await expect(info).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(info).toHaveAttribute('aria-pressed', 'true');
  await expect(rules).toHaveAccessibleDescription(/These rules apply to all stations[.]/);
  await expect(rules).toHaveAttribute('aria-expanded', 'false');

  await pressTab(page);
  await expect(reset).toBeFocused();
  await pressTab(page);
  await expect(add).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading).toContainText('(1)');
  await expect(rules).toHaveAttribute('aria-expanded', 'false');

  await pressTab(page, { shift: true });
  await expect(reset).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(heading).toContainText('(0)');
  await expect(rules).toHaveAttribute('aria-expanded', 'false');
  await pressTab(page);
  await expect(add).toBeFocused();
  await page.keyboard.press('Enter');
  await pressTab(page);
  // The collapsed body has no accessible role to query, so ask where focus went.
  await expect
    .poll(() => frame.evaluate((element) => element.contains(document.activeElement)), {
      message: 'Tab reached a control in the collapsed body',
    })
    .toBe(false);

  await rules.focus();
  await page.keyboard.press('Enter');
  await expect(frame.getByRole('listitem')).toHaveText(['Rule 1']);
  await add.focus();
  await pressTab(page);
  await expect(field, 'Tab did not reach the expanded body').toBeFocused();

  // The application's Container insets only the revealed region.
  const body = frame.getByTestId('rules-body-container');
  const edges = await body.locator(':scope > .hielo-container__body').evaluate((element) => {
    const group = element.parentElement!.getBoundingClientRect();
    const content = element.getBoundingClientRect();
    return [content.left - group.left, group.right - content.right];
  });
  expect(Math.min(...edges), 'the revealed content is missing its inline inset').toBeGreaterThan(0);
  expect(Math.abs(edges[0]! - edges[1]!), 'the revealed content is off center').toBeLessThan(1);

  await field.fill('Keep the daily backup');
  await rules.focus();
  await page.keyboard.press('Space');
  await expect(rules).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toBeHidden();
  await expect(rules).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('Keep the daily backup');
});

test('an expandable section header action sits at the inline end and wraps beneath when narrow', async ({
  page,
}) => {
  const frame = page.getByTestId('rules-frame');
  const box = async (name: string) =>
    (await frame.getByRole('button', { name, exact: true }).boundingBox())!;
  const description = async () =>
    (await frame
      .getByText('Older readings are deleted by these rules.', { exact: true })
      .boundingBox())!;
  const edges = async () => {
    const outer = (await frame.boundingBox())!;
    const action = await box('Add rule');
    const heading = await box('Retention rules');
    return { outer, action, heading };
  };

  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate((value) => (document.documentElement.dir = value), dir);
    const { outer, action, heading } = await edges();
    expect(
      action.y < heading.y + heading.height && heading.y < action.y + action.height,
      `${dir}: the action left the heading row`,
    ).toBe(true);
    const gap =
      dir === 'ltr' ? outer.x + outer.width - (action.x + action.width) : action.x - outer.x;
    expect(Math.abs(gap), `${dir}: the action is not at the inline end`).toBeLessThan(1);
  }

  await page.evaluate(() => (document.documentElement.dir = 'ltr'));
  await frame.evaluate((element: HTMLElement) => (element.style.width = '240px'));
  await expect
    .poll(async () => (await box('Add rule')).y, { message: 'the action did not wrap' })
    .toBeGreaterThanOrEqual((await description()).y + (await description()).height);
  expect(
    await frame.evaluate((element) => element.scrollWidth > element.clientWidth),
    'the wrapped header overflows sideways',
  ).toBe(false);
});
