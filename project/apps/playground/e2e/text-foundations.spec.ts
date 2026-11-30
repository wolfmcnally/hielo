import { expect, test } from '@playwright/test';

import { openPrimitives, pressTab } from './fixtures';

test('styled Link keeps its external icon and accessible description', async ({ page }) => {
  await openPrimitives(page);
  const related = page.getByRole('list', { name: 'Related', exact: true });
  const internal = related.getByRole('link', { name: 'Access policies', exact: true });
  const guide = related.getByRole('link', { name: 'Station guide', exact: true });

  await expect(internal).toHaveAccessibleDescription('');
  await expect(guide).toHaveCSS('font-size', '18px');
  await expect(guide).toHaveCSS('font-weight', '650');
  await expect(guide).toHaveCSS('text-decoration-line', 'underline');
  await expect(guide).toHaveAttribute('target', '_blank');
  await expect(guide).toHaveAccessibleDescription('Opens in a new tab');
  const glyph = guide.locator('svg.hielo-link__external');
  await expect(glyph).toBeVisible();
  await expect(glyph).toHaveAttribute('aria-hidden', 'true');
});

// List and TextContent in a real browser: TextContent spaces its own prose, yields to the
// application and leaves a List inside it alone; a List lays its items out with its step; and
// long code wraps inside its block without widening the page. The example is on the primitives
// page.

test('TextContent spaces its prose, yields to the application and leaves a List alone', async ({
  page,
}) => {
  // A prose default with any weight beats an application's element rule declared before it; one
  // that reaches classed elements re-indents and re-spaces a List or any embedded widget.
  await openPrimitives(page);
  await page.evaluate(() => {
    const style = document.createElement('style');
    style.textContent = 'p { margin-block-end: 3px; }';
    document.head.prepend(style);
  });
  const prose = page.getByTestId('text-region').locator('.hielo-text-content').first();
  await expect(prose.locator('p').first()).toHaveCSS('margin-block-end', '3px');
  await expect(prose.locator('ul:not([class]) > li').nth(1)).toHaveCSS('margin-block-start', '4px');
  const list = page.getByTestId('text-nested-list');
  await expect(list).toHaveCSS('padding-inline-start', '0px');
  await expect(list).toHaveCSS('list-style-type', 'none');
  await expect(list.locator('li').nth(1)).toHaveCSS('margin-block-start', '0px');
});

test('a List stacks its items with its spacing step', async ({ page }) => {
  // A gap on an element that has lost its flex layout spaces nothing.
  await openPrimitives(page);
  const steps = page.getByTestId('text-steps');
  await expect(steps).toHaveCSS('display', 'flex');
  await expect(steps).toHaveAttribute('start', '3');
  await expect(steps).toHaveCSS('list-style-type', 'decimal');
  const items = steps.locator(':scope > li');
  const [first, second] = await items.evaluateAll((all) =>
    all.map((item) => item.getBoundingClientRect()),
  );
  expect(Math.round(second!.top - first!.bottom)).toBe(4);
  const bordered = items.nth(1);
  await expect(items.first()).toHaveCSS('border-block-start-width', '0px');
  await expect(bordered).toHaveCSS('border-block-start-width', '1px');
  await expect(bordered).toHaveCSS('border-block-start-style', 'solid');
  await expect(bordered).toHaveCSS('display', 'list-item');
  await expect(bordered.locator('ul > li').nth(1), 'outer divider reached a nested item').toHaveCSS(
    'border-block-start-width',
    '0px',
  );

  await bordered.evaluate((item) => item.before(document.createElement('template')));
  await expect(bordered, 'divider crossed an intervening element').toHaveCSS(
    'border-block-start-width',
    '0px',
  );
});

test('List opt-in item padding pads direct items without altering gap, markers or nested items', async ({
  page,
}) => {
  // Logical block padding belongs only on each direct item: applying the public modifier must not
  // change the list's own padding, inter-item gap, ordered markers, dividers, or nested items.
  await openPrimitives(page);
  const steps = page.getByTestId('text-steps');
  const items = steps.locator(':scope > li');
  const nested = items.nth(1).locator('ul > li');

  for (const item of [items.first(), items.nth(1)]) {
    await expect(item).toHaveCSS('padding-block-start', '0px');
    await expect(item).toHaveCSS('padding-block-end', '0px');
  }
  const measureGap = async () => {
    const [first, second] = await items.evaluateAll((all) =>
      all.map((item) => item.getBoundingClientRect()),
    );
    return Math.round(second!.top - first!.bottom);
  };
  const baselineGap = await measureGap();
  expect(baselineGap).toBe(4);

  await steps.evaluate((list) => list.classList.add('hielo-list--item-padding-3'));

  const expectedPadding = await steps.evaluate((list) =>
    getComputedStyle(list).getPropertyValue('--hielo-space-3').trim(),
  );
  expect(Number.parseFloat(expectedPadding)).toBeGreaterThan(0);

  for (const item of [items.first(), items.nth(1)]) {
    await expect(item).toHaveCSS('padding-block-start', expectedPadding);
    await expect(item).toHaveCSS('padding-block-end', expectedPadding);
    await expect(item).toHaveCSS('padding-inline-start', '0px');
    await expect(item).toHaveCSS('padding-inline-end', '0px');
    await expect(item).toHaveCSS('display', 'list-item');
  }
  await expect(steps).toHaveCSS('padding-block-start', '0px');
  await expect(steps).toHaveCSS('padding-block-end', '0px');
  await expect(steps).toHaveCSS('row-gap', `${baselineGap}px`);
  expect(await measureGap()).toBe(baselineGap);
  await expect(steps).toHaveAttribute('start', '3');
  await expect(steps).toHaveCSS('list-style-type', 'decimal');
  await expect(items.first()).toHaveCSS('border-block-start-width', '0px');
  await expect(items.nth(1)).toHaveCSS('border-block-start-width', '1px');
  await expect(items.nth(1)).toHaveCSS('border-block-start-style', 'solid');

  for (const item of [nested.first(), nested.nth(1)]) {
    await expect(item, 'outer item padding reached a nested item').toHaveCSS(
      'padding-block-start',
      '0px',
    );
    await expect(item, 'outer item padding reached a nested item').toHaveCSS(
      'padding-block-end',
      '0px',
    );
  }
});

test('long code wraps inside its block at a narrow width', async ({ page }) => {
  // A pre that scrolls hides its end from a keyboard user; one that overflows, or that widens
  // the prose around it, widens the page.
  await page.setViewportSize({ width: 360, height: 800 });
  await openPrimitives(page);
  const region = page.getByTestId('text-region');
  await page.getByTestId('text-code').scrollIntoViewIfNeeded();
  const overflow = await region.evaluate((element) =>
    [element, ...element.querySelectorAll('.hielo-text-content, pre')]
      .filter((node) => node.scrollWidth > node.clientWidth)
      .map((node) => node.className || node.tagName),
  );
  expect(overflow).toEqual([]);
  const width = await region.evaluate((element) => element.getBoundingClientRect().right);
  expect(width).toBeLessThanOrEqual(360);
});

test('List items put the icon first, actions at the end of the content row and notes beneath', async ({
  page,
}) => {
  // Actions that sit after the content instead of at the item's end, or a note beside the
  // content, lose the layout; an empty region that still renders takes a gap of its own.
  await openPrimitives(page);
  const rules = page.getByRole('list', { name: 'Rules on this station', exact: true });
  await expect(rules).toHaveAttribute('data-testid', 'text-rules');
  const box = async (selector: string, index: number) =>
    (await rules.locator('li').nth(index).locator(selector).boundingBox())!;
  const item = await box('.hielo-list-item', 0);
  const icon = await box('.hielo-list-item__icon', 0);
  const name = await box('.hielo-list-item__content', 0);
  const edit = await box('.hielo-list-item__actions', 0);
  const note = await box('.hielo-list-item__secondary', 0);
  expect(Math.abs(icon.x - item.x), 'icon off the item start').toBeLessThan(1);
  expect(name.x, 'content overlaps the icon').toBeGreaterThan(icon.x + icon.width);
  expect(
    Math.abs(edit.x + edit.width - (item.x + item.width)),
    'wide actions off the item end',
  ).toBeLessThan(1);
  expect(edit.y, 'wide actions off the content row').toBeLessThan(name.y + name.height);
  expect(note.y, 'note beside the content').toBeGreaterThanOrEqual(name.y + name.height - 1);
  expect(Math.abs(note.x - name.x), 'note not under the content').toBeLessThan(1);

  // The third rule has no icon or actions: its name starts at the item's start and fills it.
  const bare = await box('.hielo-list-item', 2);
  const bareName = await box('.hielo-list-item__content', 2);
  expect(Math.abs(bareName.x - bare.x), 'empty icon region takes space').toBeLessThan(1);
  expect(Math.abs(bareName.width - bare.width), 'empty actions region takes space').toBeLessThan(1);
});

test('List item actions wrap beneath a long name at a narrow width, inside the item', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openPrimitives(page);
  const rules = page.getByRole('list', { name: 'Rules on this station', exact: true });
  const second = rules.locator('li').nth(1);
  await second.scrollIntoViewIfNeeded();
  const item = (await second.locator('.hielo-list-item').boundingBox())!;
  const name = (await second.locator('.hielo-list-item__content').boundingBox())!;
  const edit = (await second.locator('.hielo-list-item__actions').boundingBox())!;
  expect(edit.y, 'narrow actions not wrapped').toBeGreaterThanOrEqual(name.y + name.height - 1);
  expect(
    Math.abs(edit.x + edit.width - (item.x + item.width)),
    'wrapped actions off the item end',
  ).toBeLessThan(1);
  const overflow = await rules.evaluate((list) => list.scrollWidth > list.clientWidth);
  expect(overflow, 'items overflow the list').toBe(false);
});

test('a List of items keeps its markers', async ({ page }) => {
  // Laying out the li itself as flex drops its marker silently.
  await openPrimitives(page);
  const rules = page.getByTestId('text-rules');
  const items = rules.locator(':scope > li');
  await expect(items.first(), 'item lost its marker').toHaveCSS('display', 'list-item');
  await expect(rules).toHaveCSS('list-style-type', 'disc');
  await expect(items.first()).toHaveCSS('border-block-start-width', '0px');
  await expect(items.nth(1)).toHaveCSS('border-block-start-width', '1px');
  const related = page.getByRole('list', { name: 'Related', exact: true });
  await expect(related.locator(':scope > li').nth(1)).toHaveCSS('border-block-start-width', '0px');
});

test("a List item's content and actions keep their own names and Tab order", async ({ page }) => {
  // A wrapper that took focus, or actions placed before the content, would break the order; an
  // exposed icon would add to what is read.
  await openPrimitives(page);
  const rules = page.getByRole('list', { name: 'Rules on this station', exact: true });
  const first = rules.getByRole('listitem').first();
  await expect(first.locator('.hielo-list-item__icon')).toHaveAttribute('aria-hidden', 'true');
  const name = first
    .locator('.hielo-list-item__content')
    .getByText('Archive logs', { exact: true });
  await expect(name).toHaveRole('link');
  await expect(name).toHaveAccessibleName('Archive logs');
  await name.focus();
  await pressTab(page);
  await expect(first.getByRole('button', { name: 'Edit Archive logs', exact: true })).toBeFocused();
});

test('sortable List preserves item identity and focus and announces keyboard and pointer moves', async ({
  page,
}) => {
  await openPrimitives(page);
  const list = page.getByRole('list', { name: 'Rule priority', exact: true });
  const rows = list.locator(':scope > li');
  const archive = rows.filter({ hasText: 'Archive logs' });
  const expire = rows.filter({ hasText: 'Expire incomplete uploads' });
  const down = archive.getByRole('button', { name: 'Archive logs: Move down', exact: true });
  const originalArchive = await archive.elementHandle();
  const originalDown = await down.elementHandle();
  const names = list.locator(':scope > li .hielo-list-item__content');
  const initialOrder = [
    'Archive logs',
    'Expire incomplete uploads after seven days without activity',
    'Tag reports',
  ];
  const live = page.locator('[data-testid="text-priority"] + [aria-live="polite"]');
  await expect(names).toHaveText(initialOrder);
  await expect(live).toBeEmpty();

  await down.focus();
  await page.keyboard.press('Space');
  await expect(names).toHaveText([initialOrder[1]!, initialOrder[0]!, initialOrder[2]!]);
  await expect(down).toBeFocused();
  expect(await down.evaluate((button, original) => button === original, originalDown)).toBe(true);
  await expect(live).toHaveText('Moved Archive logs to position 2 of 3');

  await list.scrollIntoViewIfNeeded();
  const grip = await archive.locator('.hielo-list-item__grip').boundingBox();
  const target = await expire.boundingBox();
  expect(grip, 'the source grip is visible').not.toBeNull();
  expect(target, 'the target row is visible').not.toBeNull();
  await page.mouse.move(grip!.x + grip!.width / 2, grip!.y + grip!.height / 2);
  await page.mouse.down();
  await page.mouse.move(target!.x + target!.width / 2, target!.y + target!.height / 4, {
    steps: 8,
  });
  await expect(expire).toHaveAttribute('data-drop', 'before');
  await page.mouse.up();
  await expect(names).toHaveText(initialOrder);
  expect(await archive.evaluate((row, original) => row === original, originalArchive)).toBe(true);
  await expect(list.locator('[data-drop], [data-dragging]')).toHaveCount(0);
  await expect(live).toHaveText('Moved Archive logs to position 1 of 3');

  await page.getByRole('checkbox', { name: 'Disable reordering' }).check();
  await expect(list.locator('.hielo-list-item__grip')).toHaveCount(0);
  await expect(list.getByRole('button')).toHaveCount(6);
  await expect(list.locator('button:disabled')).toHaveCount(6);
  await expect(names).toHaveText(initialOrder);
  await expect(live).toHaveText('Moved Archive logs to position 1 of 3');
});

test('an Avatar shows its picture across the circle and falls back to its initials when the picture fails', async ({
  page,
}) => {
  // A picture that does not fill the circle leaves an accent ring, one that is stretched or not
  // clipped loses the round crop, one that keeps its own name reads twice, and a failed picture
  // without its fallback is an empty circle.
  await openPrimitives(page);
  const region = page.getByTestId('text-components');
  const pictured = region.getByRole('img', { name: 'Mira Lind', exact: true });
  await expect(pictured).toHaveCount(1);
  await expect(pictured.getByRole('img'), 'the picture is exposed as a second image').toHaveCount(
    0,
  );
  const picture = pictured.locator('img');
  await expect
    .poll(() => picture.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth))
    .toBeGreaterThan(0);
  const circle = await pictured.boundingBox();
  const drawn = await picture.boundingBox();
  expect(
    circle &&
      drawn &&
      Math.abs(circle.width - drawn.width) < 1 &&
      Math.abs(circle.height - drawn.height) < 1,
    'the picture does not fill the circle',
  ).toBe(true);
  const crop = await picture.evaluate((img) => {
    const wrapper = getComputedStyle(img.parentElement!);
    return [getComputedStyle(img).objectFit, wrapper.overflow, wrapper.borderTopLeftRadius];
  });
  expect(crop, 'the picture is not cropped to the circle').toEqual(['cover', 'hidden', '50%']);

  const failed = region.getByRole('img', { name: 'Tove Strand', exact: true });
  await expect(failed.locator('img'), 'the failed picture is still shown').toHaveCount(0);
  await expect(failed).toHaveText('TS');
});

test('an Avatar whose picture failed before hydration shows its initials once hydrated', async ({
  page,
}) => {
  // Under a script policy that refuses inline handlers, the server markup's error handler never
  // runs, so only the adopted image's own state tells hydration the picture already failed.
  await page.route('**/hydration.html', async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), 'content-security-policy': "script-src 'self'" },
    });
  });
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (url) => url.pathname.endsWith('.js'),
    async (route) => {
      await held;
      await route.continue();
    },
  );
  await page.goto('/hydration.html', { waitUntil: 'commit' });
  const early = page.locator('#app .probe-avatar [aria-label="Failed early"]');
  await expect
    .poll(() => early.locator('img').evaluate((img: HTMLImageElement) => img.complete))
    .toBe(true);
  await expect(early).toHaveText('TS');
  await expect(early.locator('img')).toHaveClass(/hielo-avatar__image--pending/);
  release();
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  await expect(early.locator('img'), 'the early-failed picture is still shown').toHaveCount(0);
  await expect(early).toHaveText('TS');
});

test('an Avatar shows initials during slow requests and retries a changed picture', async ({
  page,
}) => {
  let releaseError!: () => void;
  const heldError = new Promise<void>((resolve) => (releaseError = resolve));
  let releaseSuccess!: () => void;
  const heldSuccess = new Promise<void>((resolve) => (releaseSuccess = resolve));
  let requests = 0;
  await page.route('**/avatar-retry.svg', async (route) => {
    requests += 1;
    if (requests === 1) {
      await heldError;
      await route.fulfill({ status: 404 });
    } else {
      await heldSuccess;
      await route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40"/>',
      });
    }
  });
  await page.goto('/hydration.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  const probe = page.locator('#app .probe-avatar');
  const avatar = probe.getByRole('img', { name: 'Retried', exact: true });
  const next = probe.getByRole('button', { name: 'Next picture', exact: true });
  const image = avatar.locator('img');
  const address = new URL('/avatar-retry.svg', page.url()).toString();
  const other =
    'data:image/svg+xml,' +
    encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"/>');
  const expectOneName = async () => {
    await expect(avatar).toHaveCount(1);
    await expect(avatar.getByRole('img')).toHaveCount(0);
  };

  await expect(avatar).toHaveText('RA');
  await next.click();
  await expect.poll(() => requests).toBe(1);
  await expect(avatar).toHaveText('RA');
  await expect(image).toHaveCSS('opacity', '0');
  await expectOneName();
  releaseError();
  await expect(image).toHaveCount(0);
  await expect(avatar).toHaveText('RA');
  await expectOneName();

  await next.click();
  await expect(image).toHaveJSProperty('currentSrc', other);
  await expect(image).toHaveCSS('opacity', '1');
  await expect(avatar).toHaveText('');

  await next.click();
  await expect.poll(() => requests).toBe(2);
  await expect(avatar).toHaveText('RA');
  await expect(image).toHaveCSS('opacity', '0');
  await expectOneName();
  releaseSuccess();
  await expect(image).toHaveJSProperty('currentSrc', address);
  await expect(image).toHaveCSS('opacity', '1');
  await expect(avatar).toHaveText('');
  await expectOneName();
});

test('an Avatar falls back after a responsive candidate fails and retries a changed source set', async ({
  page,
}) => {
  await page.route('**/avatar-responsive-*.svg', (route) =>
    route.request().url().endsWith('/avatar-responsive-broken.svg')
      ? route.fulfill({ status: 404 })
      : route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"/>',
        }),
  );
  await page.goto('/hydration.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  const probe = page.locator('#app .probe-avatar');
  const avatar = probe.getByRole('img', { name: 'Responsive portrait', exact: true });
  const next = probe.getByRole('button', { name: 'Next responsive picture', exact: true });
  const image = avatar.locator('img');
  const broken = page.waitForResponse('**/avatar-responsive-broken.svg');
  await next.click();
  expect((await broken).status()).toBe(404);
  await expect(image).toHaveCount(0);
  await expect(avatar).toHaveText('RP');

  await next.click();
  const recovered = new URL('/avatar-responsive-recovered.svg', page.url()).toString();
  await expect
    .poll(() =>
      image.evaluateAll((images: HTMLImageElement[]) =>
        images.filter((img) => img.complete && img.naturalWidth > 0).map((img) => img.currentSrc),
      ),
    )
    .toEqual([recovered]);
  await expect(avatar.getByRole('img')).toHaveCount(0);
});
