import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test';

import { prepareCapture } from './capture';
import { openFileBrowser, openPrimitives, openScale, openTable, wordLines } from './fixtures';

// Touches go through the Chromium DevTools protocol, so a contact can be held, moved and
// released as a finger would; the browser's own gesture handling decides what they become (a
// held contact alone is not a long press there, so that one is a held tap gesture).
async function touch(page: Page): Promise<CDPSession> {
  return page.context().newCDPSession(page);
}
const centre = async (target: Locator) => {
  const box = (await target.boundingBox())!;
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
};
async function press(cdp: CDPSession, x: number, y: number) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
}
async function moveTo(
  cdp: CDPSession,
  from: { x: number; y: number },
  to: { x: number; y: number },
) {
  for (let step = 1; step <= 10; step += 1) {
    const x = Math.round(from.x + ((to.x - from.x) * step) / 10);
    const y = Math.round(from.y + ((to.y - from.y) * step) / 10);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  }
}
async function release(cdp: CDPSession) {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
// A long press: a held tap, as the browser's gesture recognizer sees one. Where the browser
// turns it into a context menu event (Android, and Chromium's touch emulation on macOS) that
// event is the platform's own; Chromium on Linux never makes one from touch, so there the
// event the platform would send is dispatched at the same point once the contact lifts.
async function longPress(page: Page, cdp: CDPSession, target: Locator) {
  await target.scrollIntoViewIfNeeded();
  const at = await centre(target);
  await page.evaluate(() => {
    const seen = { count: 0 };
    (window as unknown as { hieloMenus: typeof seen }).hieloMenus = seen;
    window.addEventListener('contextmenu', () => (seen.count += 1), { capture: true });
  });
  await cdp.send('Input.synthesizeTapGesture', {
    x: at.x,
    y: at.y,
    duration: 1000,
    tapCount: 1,
    gestureSourceType: 'touch',
  });
  await page.evaluate(({ x, y }) => {
    if ((window as unknown as { hieloMenus: { count: number } }).hieloMenus.count === 0) {
      const options = { bubbles: true, cancelable: true, clientX: x, clientY: y };
      document
        .elementFromPoint(x, y)
        ?.dispatchEvent(new PointerEvent('contextmenu', { ...options, pointerType: 'touch' }));
    }
  }, at);
}

const tree = (page: Page) => page.getByRole('tree', { name: 'Local directory' });
const treeItem = (page: Page, name: string) =>
  tree(page).locator(`[role="treeitem"][data-label="${name}"]`);

async function expandDocs(page: Page) {
  await treeItem(page, 'docs').focus();
  await page.keyboard.press('ArrowRight');
  await expect(treeItem(page, 'archive')).toBeVisible();
}

test('a swipe on a row scrolls its region and starts no drag', async ({ page }) => {
  await openScale(page, { fixture: 'deep', view: 'tree' });
  const big = page.getByRole('tree', { name: 'Large tree' });
  await big.locator('[data-label="level-1"]').focus();
  await page.keyboard.press('ArrowRight');
  await big.locator('[data-label="a-1"]').focus();
  await page.keyboard.press('ArrowRight');
  await big.evaluate((element) => element.scrollIntoView({ block: 'end' }));
  const cdp = await touch(page);
  const start = await centre(big);
  await press(cdp, start.x, start.y + 100);
  await moveTo(cdp, { x: start.x, y: start.y + 100 }, { x: start.x, y: start.y - 120 });
  await expect(page.locator('[data-dragging]'), 'a swipe on a row started a drag').toHaveCount(0);
  await release(cdp);
  await expect
    .poll(() => big.evaluate((element) => element.scrollTop), {
      message: 'a swipe on a row did not scroll the region',
    })
    .toBeGreaterThan(50);
});

test('tree taps select and only an explicit Open activates on touch', async ({ page }) => {
  await page.goto('/?touch#/files/inline-controls');
  const inlineTree = page.getByRole('tree', { name: 'Inline documents' });
  const row = (name: string) => inlineTree.locator(`[role="treeitem"][data-label="${name}"]`);
  const label = (name: string) => row(name).locator('.hielo-tree__label');
  const activated = page.getByTestId('activated');

  await row('Folder').locator('button.hielo-expand').tap();
  await expect(row('Folder')).toHaveAttribute('aria-expanded', 'true');
  await expect(row('Folder')).toHaveAttribute('aria-selected', 'false');

  await label('Guide').tap();
  await expect(row('Guide')).toHaveAttribute('aria-selected', 'true');
  await expect(activated).toHaveText('none');
  await label('Notes').tap();
  await expect(row('Notes')).toHaveAttribute('aria-selected', 'false');
  await expect(row('Notes').getByRole('button', { name: 'Open' })).toHaveCount(0);

  await label('Guide').tap();
  await expect(row('Guide')).toHaveAttribute('aria-selected', 'false');
  // Emulated Chromium can consume a touch double-tap as zoom. Inject the MouseEvent a
  // browser can emit for this gesture, after the real touch input has reached the row.
  await label('Guide').dispatchEvent('dblclick', { detail: 2 });
  await expect(activated).toHaveText('none');

  await row('Guide').getByRole('button', { name: 'Open', exact: true }).tap();
  await expect(activated).toHaveText('Guide');
  await expect(row('Guide')).toHaveAttribute('aria-selected', 'false');

  await label('Item 0').dblclick();
  await expect(activated).toHaveText('Item 0');
  await row('Guide').press('Enter');
  await expect(activated).toHaveText('Guide');
});

test('a long press on an item opens exactly one actions menu', async ({ page }) => {
  await openFileBrowser(page);
  await longPress(page, await touch(page), treeItem(page, 'src').locator('.hielo-tree__label'));
  await expect(page.getByRole('menu'), 'a long press did not open one menu').toHaveCount(1);
  await expect(page.getByRole('menuitem', { name: 'Move…', exact: true })).toBeVisible();
});

test('a touch moving across another menubar item while a menu is open does not switch to it', async ({
  page,
}) => {
  await openPrimitives(page);
  const bar = page.getByRole('menubar', { name: 'Editor' });
  await bar.getByRole('menuitem', { name: 'File' }).tap();
  await expect(page.getByRole('menu', { name: 'File' })).toBeVisible();
  const cdp = await touch(page);
  const at = await centre(bar.getByRole('menuitem', { name: 'Edit' }));
  await press(cdp, at.x, at.y);
  await moveTo(cdp, at, { x: at.x + 4, y: at.y });
  const expanded = await bar.locator('[aria-expanded="true"]').allTextContents();
  await release(cdp);
  expect(expanded, 'a touch move switched menus').not.toContain('Edit');
});

test('dragging by the grip moves an item, and a refused target changes nothing', async ({
  page,
}) => {
  await openFileBrowser(page);
  await expandDocs(page);
  const cdp = await touch(page);
  const notes = treeItem(page, 'notes');
  const grip = notes.locator('.hielo-grip');
  await expect(notes).toHaveAttribute('aria-selected', 'false');
  await grip.tap();
  await expect(notes).toHaveAttribute('aria-selected', 'false');
  // Onto a file: refused, with its reason.
  let from = await centre(grip);
  let to = await centre(treeItem(page, 'readme.md').first());
  await press(cdp, from.x, from.y);
  await moveTo(cdp, from, to);
  await expect(
    page.locator('.hielo-tree [aria-live="assertive"]').first(),
    'the touch drag ended before it reached a target',
  ).toHaveText("Can't move into readme.md: Not a destination");
  await release(cdp);
  await expect(treeItem(page, 'notes'), 'a refused touch drop moved the folder').toHaveAttribute(
    'aria-level',
    '2',
  );
  await expect(notes).toHaveAttribute('aria-selected', 'false');
  // Onto a folder.
  from = await centre(grip);
  to = await centre(treeItem(page, 'archive'));
  await press(cdp, from.x, from.y);
  await moveTo(cdp, from, to);
  await expect(treeItem(page, 'archive')).toHaveAttribute('data-drop', 'inside');
  await release(cdp);
  await expect(treeItem(page, 'notes'), 'the grip drag did not move the folder').toHaveAttribute(
    'aria-level',
    '3',
  );
  await expect(notes).toHaveAttribute('aria-selected', 'false');
});

test('touch targets are at least 24 by 24 pixels', async ({ page }) => {
  await openFileBrowser(page);
  await page.getByRole('radio', { name: 'Table', exact: true }).check();
  const sizes = await page.evaluate(() =>
    [
      '.hielo-expand',
      '.hielo-grip',
      '.hielo-selection',
      '.hielo-table__row-actions button[aria-haspopup]',
      '.hielo-table__sort',
    ].map((selector) => {
      const element = document.querySelector(selector);
      const box = element?.getBoundingClientRect();
      return { selector, width: box?.width ?? 0, height: box?.height ?? 0 };
    }),
  );
  for (const { selector, width, height } of sizes) {
    expect(Math.min(width, height), `${selector} is smaller than 24 pixels`).toBeGreaterThanOrEqual(
      24,
    );
  }
});

test('a larger target minimum set on a region enlarges its drag grips', async ({ page }) => {
  await openFileBrowser(page, { view: 'table' });
  const region = page.locator('.hielo-table').first();
  await region.evaluate((element) => element.style.setProperty('--hielo-target-min', '32px'));
  const grip = (await region.locator('.hielo-grip').first().boundingBox())!;
  expect(
    Math.min(grip.width, grip.height),
    'the grip ignores --hielo-target-min',
  ).toBeGreaterThanOrEqual(32);
});

test('a long press on a table row opens its actions menu', async ({ page }) => {
  await openFileBrowser(page);
  await page.getByRole('radio', { name: 'Table', exact: true }).check();
  const row = page.locator('tbody tr[data-row-key]').filter({ hasText: 'package.json' });
  await longPress(page, await touch(page), row.locator('td').nth(1));
  await expect(page.getByRole('menu'), 'a long press on a row did not open one menu').toHaveCount(
    1,
  );
  await expect(page.getByRole('menuitem', { name: 'Move…', exact: true })).toBeVisible();
});

test('column resize handles are at least 24 pixels wide', async ({ page }) => {
  await openTable(page);
  const handle = page.getByRole('separator', { name: 'Resize Name' });
  const size = (await handle.boundingBox())!;
  expect(size.width, 'a resize handle is narrower than 24 pixels').toBeGreaterThanOrEqual(24);
});

test('a narrow table keeps words whole and scrolls sideways', async ({ page }) => {
  await openFileBrowser(page, { view: 'table' });
  const grid = page.getByRole('treegrid', { name: 'Local directory' });
  const region = page.locator('.hielo-table__region').filter({ has: grid });
  const rows = grid.locator('tbody tr[data-row-key]');
  const first = rows.first();
  const actions = first.getByRole('button', { name: /^Actions/ });
  const kind = first.getByRole('gridcell').nth(1);
  await expect(actions).toBeVisible();
  // Each word is measured in the visible element that shows it: a file name, a Kind cell and
  // a row's Actions button (the caption and column headings hold the same words, unwrapped).
  const name = rows.filter({ hasText: 'package.json' }).locator('.hielo-table__tree-label');
  for (const [where, word] of [
    [name, 'package.json'],
    [kind, 'directory'],
    [actions, 'Actions'],
  ] as const) {
    expect(await wordLines(where, word), `"${word}" breaks across lines`).toBe(1);
  }
  // The table is wider than the phone: its region overflows, not the page, and joins the tab order.
  // The region's client box (inside its border) and the Actions button's edges.
  const edges = () =>
    actions.evaluate((button) => {
      const outer = button.closest('.hielo-table__region')!;
      const box = outer.getBoundingClientRect();
      const inner = button.getBoundingClientRect();
      const regionLeft = box.left + outer.clientLeft;
      return {
        regionLeft,
        regionRight: regionLeft + outer.clientWidth,
        left: inner.left,
        right: inner.right,
      };
    });
  const before = await edges();
  expect(before.right, 'Actions already fits beside the other columns').toBeGreaterThan(
    before.regionRight,
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
    'the page itself scrolls sideways',
  ).toBe(true);
  await expect(region).toHaveAttribute('tabindex', '0');
  // A sideways swipe across a row scrolls the region until the Actions button is fully in view.
  const from = await centre(kind);
  const cdp = await touch(page);
  await press(cdp, from.x + 60, from.y);
  await moveTo(cdp, { x: from.x + 60, y: from.y }, { x: from.x - 160, y: from.y });
  await release(cdp);
  await expect
    .poll(() => region.evaluate((element) => element.scrollLeft), {
      message: 'a sideways swipe did not scroll the region',
    })
    .toBeGreaterThan(0);
  await expect
    .poll(
      async () => {
        const after = await edges();
        return after.left >= after.regionLeft && after.right <= after.regionRight;
      },
      { message: 'the swipe did not bring Actions fully into view' },
    )
    .toBe(true);
});

// The coarse-pointer layout: larger targets and the drag grip, in the light comfortable
// appearance. A baseline per platform, like the visual spec's.
test('the file table under a coarse pointer', async ({ page }) => {
  await openFileBrowser(page, { view: 'table' });
  await prepareCapture(page);
  const grid = page.getByRole('treegrid', { name: 'Local directory' });
  await expect(grid.locator('tbody tr[data-row-key]').first()).toBeVisible();
  await expect(page.locator('.hielo-table').filter({ has: grid })).toHaveScreenshot(
    'coarse-table.png',
  );
});
