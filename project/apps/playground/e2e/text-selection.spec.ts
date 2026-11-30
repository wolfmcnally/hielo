import { expect, test, type Locator, type Page } from '@playwright/test';

// Control text is not copyable content: a pointer drag across a control selects the ordinary
// text around it, never the control's own labels, while messages, links and caller content stay
// selectable. The example is the playground page `#/primitives`, section "Control text
// selection". These are desktop engines on macOS; they are not evidence for a physical iPad.

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto('/#/primitives/selection');
  await expect(page.getByTestId('sel-picker')).toBeVisible();
});

/**
 * Presses the pointer on the first character of `from`'s text, drags to the last character of
 * `to`'s text and returns the selection as it stands before the release, then releases.
 */
async function dragBetween(page: Page, from: Locator, to: Locator): Promise<string> {
  const point = (element: Element, last: boolean) => {
    const texts: Text[] = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent?.trim()) texts.push(node as Text);
    }
    const node = last ? texts[texts.length - 1]! : texts[0]!;
    const offset = last ? node.textContent!.trimEnd().length - 1 : node.textContent!.search(/\S/);
    const range = document.createRange();
    range.setStart(node, offset);
    range.setEnd(node, offset + 1);
    const box = range.getBoundingClientRect();
    return { x: last ? box.right - 1 : box.left + 1, y: box.top + box.height / 2 };
  };
  // Both ends inside the viewport: a drag that leaves it selects whatever the browser scrolls to.
  await to.scrollIntoViewIfNeeded();
  await from.scrollIntoViewIfNeeded();
  const start = await from.evaluate(point, false);
  const end = await to.evaluate(point, true);
  const height = page.viewportSize()!.height;
  expect(Math.min(start.y, end.y)).toBeGreaterThan(0);
  expect(Math.max(start.y, end.y)).toBeLessThan(height);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 10 });
  const selected = await page.evaluate(() => window.getSelection()?.toString() ?? '');
  await page.mouse.up();
  return selected;
}

/** Drags across a fixture row, from its first paragraph to its last. */
const dragAcross = (page: Page, root: Locator) =>
  dragBetween(page, root.locator('p').first(), root.locator('p').last());

function expectSelection(selected: string, content: string[], control: string[]) {
  for (const text of content) {
    expect(selected, `ordinary text "${text}" was left out of the selection`).toContain(text);
  }
  for (const text of control) {
    expect(selected, `control text "${text}" was selected`).not.toContain(text);
  }
}

const CASES = [
  {
    id: 'tabs',
    control: ['Alphatab', 'Betatab'],
    content: ['Before tabs', 'Tab panel body', 'After tabs'],
  },
  {
    id: 'segmented',
    control: ['Rowsview', 'Tilesview'],
    content: ['Before segments', 'After segments'],
  },
  { id: 'menubar', control: ['Archive'], content: ['Before menubar', 'After menubar'] },
  // The second Select shows a caller's selectedContent snippet, which stays selectable.
  {
    id: 'picker',
    control: ['Northern region', 'Southern region'],
    content: ['Before picker', 'Pictured south', 'After picker'],
  },
];

for (const { id, control, content } of CASES) {
  test(`${id} control text is not selected by a drag across it`, async ({ page }) => {
    expectSelection(await dragAcross(page, page.getByTestId(`sel-${id}`)), content, control);
  });
}

test('pagination buttons and the gap are not selected, while its labels and message are', async ({
  page,
}) => {
  const root = page.getByTestId('sel-pagination');
  // Ten pages: Previous, 1 to 5, a gap, 10, Next, and the jump control.
  await expect(root.locator('.hielo-pagination__gap')).toHaveText('…');
  await expect(root.locator('.hielo-pagination__page').last()).toHaveText('10');
  const input = root.getByRole('textbox', { name: 'Go to page' });
  await input.fill('99');
  await input.press('Enter');
  await expect(root.locator('.hielo-field-message')).toHaveText('No such page here');
  expectSelection(
    await dragAcross(page, root),
    ['Before pagination', 'Go to page', 'No such page here', 'After pagination'],
    ['Previous', 'Next', '…', '10', 'Jumpbutton'],
  );
});

test('the jump field reports an invalid page in its field message and recovers', async ({
  page,
}) => {
  const root = page.getByTestId('sel-pagination');
  const nav = root.getByRole('navigation', { name: 'Selection pages' });
  const input = root.getByRole('textbox', { name: 'Go to page' });
  const message = root.locator('.hielo-field-message');
  const go = root.getByRole('button', { name: 'Jumpbutton', exact: true });
  const current = nav.locator('[aria-current="page"]');
  await expect(message, 'field message region missing before validation').toHaveAttribute(
    'aria-live',
    'polite',
  );
  await expect(message).toHaveText('');
  await input.fill('99');
  await go.focus();
  await go.click();
  await expect(current).toHaveText('1');
  await expect(input, 'focus left the field').toBeFocused();
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  const described = (await input.getAttribute('aria-describedby')) ?? '';
  expect(described.split(' '), 'field not described by its message').toContain(
    await message.getAttribute('id'),
  );
  await expect(message, 'message not in the live region').toHaveText('No such page here');
  await input.fill('2');
  await expect(input).not.toHaveAttribute('aria-invalid');
  await expect(message).toHaveText('');
  await input.press('Enter');
  await expect(current).toHaveText('2');
  // After typing, a value set without an input event, as a form reset does, is what Go reads.
  await input.fill('1');
  await input.evaluate((element: HTMLInputElement) => (element.value = '3'));
  await go.focus();
  await go.click();
  await expect(current, 'Go used a stale draft').toHaveText('3');
});

test('an empty invalid message falls back to the localized error, and a form reset clears it', async ({
  page,
}) => {
  const form = page.getByTestId('jump-form');
  const input = form.getByRole('textbox', { name: 'Form page' });
  const message = form.locator('.hielo-field-message');
  await input.fill('99');
  await form.getByRole('button', { name: 'Form go', exact: true }).click();
  await expect(message, 'an empty message showed no localized error').toHaveText('Error');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await form.getByRole('button', { name: 'Reset form', exact: true }).click();
  await expect(input).toHaveValue('1');
  await expect(input, 'a form reset left the field invalid').not.toHaveAttribute('aria-invalid');
  await expect(input).not.toHaveAttribute('aria-describedby');
  await expect(message).toHaveText('');
});

test('an open menu guards command text, not links, descriptions or disabled reasons', async ({
  page,
}) => {
  await page.getByTestId('sel-menubar').getByRole('menuitem', { name: 'Archive' }).click();
  const menu = page.getByRole('menu', { name: 'Archive' });
  await expect(menu).toBeVisible();
  // From the first item's description to the last item's disabled reason, read before release.
  const secondary = menu.locator('.hielo-menu__secondary');
  expectSelection(
    await dragBetween(page, secondary.first(), secondary.last()),
    ['Writes a copy', 'Docsite', 'Needs owner access'],
    ['Purge'],
  );
});

test('an open-ended continuation is not selected, while the current-page status is', async ({
  page,
}) => {
  await page.goto('/#/table/open-ended');
  const pager = page.getByRole('navigation', { name: 'Open pages', exact: true });
  await expect(pager.getByText('More pages may be available')).toHaveCount(1);
  const status = page
    .getByRole('navigation', { name: 'Open pages, compact', exact: true })
    .locator('.hielo-pagination__current');
  await expect(status).toHaveText('Page 1 of at least 1');
  const items = page.getByRole('list', { name: 'Items' }).locator('li');
  expectSelection(
    await dragBetween(page, items.last(), status),
    ['Page 1 of at least 1'],
    ['More pages may be available', '…'],
  );
});
