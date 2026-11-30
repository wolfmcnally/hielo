import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  openFileBrowser,
  openPrimitives,
  openTable,
  pressTab,
  forcesColors,
  NO_FORCED_COLOURS,
  type Theme,
} from './fixtures';

// The public token contract, rendered: the playground's Harbour region overrides tokens the way
// the Theming page tells an application to, and these checks read the computed styles.

const rgb = (hex: string) =>
  `rgb(${[1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16)).join(', ')})`;

const ACCENT = {
  harbour: { light: rgb('#0b6e69'), dark: rgb('#5fd3c6') },
  default: { light: rgb('#0a6bb3'), dark: rgb('#6cc0ff') },
};
const TEXT = { light: rgb('#0e1a27'), dark: rgb('#e7eef5') };
const HARBOUR_RADIUS = '14px';
const DEFAULT_RADIUS = '8px';

const harbour = (page: Page) => page.getByTestId('theming-harbour');
const plain = (page: Page) => page.getByTestId('theming-default');
const launch = (scope: Locator) => scope.getByRole('button', { name: 'Launch', exact: true });
const style = (target: Locator, property: string) =>
  target.evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);

async function setAttribute(target: Locator, name: string, value: string) {
  await target.evaluate((element, [n, v]) => element.setAttribute(n!, v!), [name, value]);
}

// WCAG contrast between two computed `rgb(r, g, b)` colours.
function contrast(a: string, b: string): number {
  const luminance = (colour: string) => {
    const [r, g, bl] = colour
      .match(/\d+(\.\d+)?/g)!
      .slice(0, 3)
      .map(Number);
    const channel = (c: number) => {
      const v = c / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(r!) + 0.7152 * channel(g!) + 0.0722 * channel(bl!);
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

// Focus reached by the keyboard: the theme switch is a click, after which a scripted focus
// alone would not show the focus-visible ring.
async function keyboardFocus(page: Page, target: Locator) {
  await target.focus();
  await pressTab(page, { shift: true });
  await pressTab(page);
  await expect(target).toBeFocused();
}

async function ring(target: Locator) {
  return target.evaluate((element) => {
    const computed = getComputedStyle(element);
    return {
      visible: element.matches(':focus-visible'),
      style: computed.outlineStyle,
      width: parseFloat(computed.outlineWidth),
      offset: parseFloat(computed.outlineOffset),
      colour: computed.outlineColor,
    };
  });
}

for (const theme of ['light', 'dark'] as Theme[]) {
  test(`in ${theme}, the Harbour override restyles its own region and nothing beside it`, async ({
    page,
  }) => {
    await openPrimitives(page, { theme });
    await expect
      .poll(() => style(launch(harbour(page)), 'background-color'))
      .toBe(ACCENT.harbour[theme]);
    expect(await style(launch(harbour(page)), 'border-top-left-radius')).toBe(HARBOUR_RADIUS);
    expect(await style(launch(plain(page)), 'background-color'), 'the override leaked').toBe(
      ACCENT.default[theme],
    );
    expect(await style(launch(plain(page)), 'border-top-left-radius')).toBe(DEFAULT_RADIUS);
  });

  test(`in ${theme}, a keyboard-focused Harbour button and menu item draw a 3:1 ring`, async ({
    page,
  }) => {
    await openPrimitives(page, { theme });
    const button = launch(harbour(page));
    await keyboardFocus(page, button);
    const background = await style(harbour(page), 'background-color');
    const focus = await ring(button);
    expect(focus.visible).toBe(true);
    expect(focus.style).toBe('solid');
    expect(focus.width).toBeGreaterThanOrEqual(2);
    expect(
      contrast(focus.colour, background),
      'the ring is too faint on the region',
    ).toBeGreaterThanOrEqual(3);

    const trigger = harbour(page).getByRole('button', { name: 'Harbour schedule' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const item = page.getByRole('menu', { name: 'Harbour schedule' }).getByRole('menuitem').first();
    await expect(item).toBeFocused();
    const itemRing = await ring(item);
    expect(itemRing.style).toBe('solid');
    expect(itemRing.width).toBeGreaterThanOrEqual(2);
    expect(
      contrast(itemRing.colour, await style(item, 'background-color')),
      'the ring is too faint on a focused menu item',
    ).toBeGreaterThanOrEqual(3);
  });
}

for (const theme of ['light', 'dark', 'forced'] as const) {
  test(`the scoped Tooltip surface has readable text in ${theme} colors`, async ({ page }) => {
    if (theme === 'forced') {
      test.skip(!forcesColors(page), NO_FORCED_COLOURS);
      await page.emulateMedia({ forcedColors: 'active' });
    }
    await openPrimitives(page, { theme: theme === 'dark' ? 'dark' : 'light' });
    const trigger = page.getByRole('button', { name: 'Next preview', exact: true });
    await trigger.focus();
    const tip = page.locator(`[id="${await trigger.getAttribute('aria-describedby')}"]`);
    await expect(tip).toBeVisible();
    await expect(tip).toHaveCSS('border-top-left-radius', '8px');
    await expect(tip).toHaveCSS('padding-inline-start', '12px');
    await expect(trigger).toHaveAccessibleDescription('Compares saved and draft previews');

    const background = await style(tip, 'background-color');
    if (theme === 'forced') {
      expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
      await expect(tip).toHaveCSS('forced-color-adjust', 'auto');
      // The surface is the system's own highlight pair, so its contrast is the palette's to give:
      // Firefox's emulated pair is under 4.5:1.
      const system = await page.evaluate(() => {
        const probe = document.body.appendChild(document.createElement('span'));
        probe.style.cssText = 'color: HighlightText; background-color: Highlight';
        const { color, backgroundColor } = getComputedStyle(probe);
        probe.remove();
        return { color, backgroundColor };
      });
      expect({ color: await style(tip, 'color'), backgroundColor: background }).toEqual(system);
    } else {
      expect(background).toBe(ACCENT.default[theme]);
      await expect(trigger).toHaveCSS('color', TEXT[theme]);
      expect(contrast(await style(tip, 'color'), background)).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('a light Harbour boundary under a dark page uses the Harbour light palette', async ({
  page,
}) => {
  await openPrimitives(page, { theme: 'dark' });
  await setAttribute(harbour(page), 'data-hielo-theme', 'light');
  await expect
    .poll(() => style(launch(harbour(page)), 'background-color'))
    .toBe(ACCENT.harbour.light);
  expect(await style(harbour(page), 'color'), 'dark text on light surfaces').toBe(TEXT.light);
});

test('an opposite-theme boundary inside Harbour resets theme tokens but keeps the global radius', async ({
  page,
}) => {
  await openPrimitives(page, { theme: 'light' });
  const row = harbour(page).locator('.row').first();
  await setAttribute(row, 'data-hielo-theme', 'dark');
  await expect.poll(() => style(launch(row), 'background-color')).toBe(ACCENT.default.dark);
  expect(await style(launch(row), 'border-top-left-radius')).toBe(HARBOUR_RADIUS);
});

test('the compact panel inside Harbour is denser and keeps the Harbour accent and radius', async ({
  page,
}) => {
  await openPrimitives(page, { theme: 'light', density: 'comfortable' });
  const panel = page.getByTestId('theming-compact');
  const compact = panel.getByRole('button', { name: 'Moor', exact: true });
  const ordinary = harbour(page)
    .locator('.row')
    .first()
    .getByRole('button', { name: 'Moor', exact: true });
  expect((await compact.boundingBox())!.height, 'the compact panel is not denser').toBeLessThan(
    (await ordinary.boundingBox())!.height,
  );
  expect((await style(panel, '--hielo-color-accent')).trim()).toBe('#0b6e69');
  expect(await style(compact, 'border-top-left-radius')).toBe(HARBOUR_RADIUS);
});

test('under forced colours the Harbour region yields to system colours and keeps a visible outline', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await openPrimitives(page);
  const button = launch(harbour(page));
  // The theme's substitutions, not the Harbour swatches, are the tokens in force.
  expect((await style(button, '--hielo-color-focus-ring')).trim()).toBe('Highlight');
  expect((await style(button, '--hielo-color-accent')).trim()).toBe('Highlight');
  await keyboardFocus(page, button);
  const focus = await ring(button);
  expect(focus.style).toBe('solid');
  expect(focus.colour, 'the outline matches the region behind it').not.toBe(
    await style(harbour(page), 'background-color'),
  );
});

for (const theme of ['light', 'dark'] as const) {
  test(`in ${theme}, authored ContentLayout headers keep text and actions legible`, async ({
    page,
  }) => {
    await openPrimitives(page, { theme });
    const surface = theme === 'light' ? rgb('#ffffff') : rgb('#16212d');

    for (const id of ['foundations-components', 'foundations-classes']) {
      const panel = page.getByTestId(id).locator('.station-header-surface');
      await expect(panel).toHaveCSS('background-color', surface);
      const title = panel.getByRole('heading', { name: 'Station settings', level: 4 });
      const description = panel.getByText('Readings and access for harbour-station');
      for (const text of [title, description]) {
        expect(contrast(await style(text, 'color'), surface)).toBeGreaterThanOrEqual(4.5);
      }

      const edit = panel.getByRole('button', { name: 'Edit', exact: true });
      await keyboardFocus(page, edit);
      const focus = await ring(edit);
      expect(focus).toMatchObject({ visible: true, style: 'solid' });
      expect(focus.width).toBeGreaterThanOrEqual(2);
      expect(contrast(focus.colour, surface)).toBeGreaterThanOrEqual(3);
      await pressTab(page);
      await expect(panel.getByRole('button', { name: 'Delete', exact: true })).toBeFocused();
    }
  });
}

test('under forced colours the composed ContentLayout header keeps its edge and focus', async ({
  page,
}) => {
  test.skip(!forcesColors(page), NO_FORCED_COLOURS);
  await page.emulateMedia({ forcedColors: 'active' });
  await openPrimitives(page);
  const panel = page.getByTestId('foundations-components').locator('.station-header-surface');
  const title = panel.getByRole('heading', { name: 'Station settings', level: 4 });
  const surface = await style(panel, 'background-color');
  const text = await style(title, 'color');
  expect(await style(panel, 'forced-color-adjust')).toBe('auto');
  expect((await style(panel, '--hielo-color-border')).trim()).toBe('CanvasText');
  expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5);
  await expect(panel).toHaveCSS('border-top-style', 'solid');
  await expect(panel).toHaveCSS('border-top-color', text);

  const edit = panel.getByRole('button', { name: 'Edit', exact: true });
  await keyboardFocus(page, edit);
  const focus = await ring(edit);
  expect(focus).toMatchObject({ visible: true, style: 'solid' });
  expect(focus.width).toBeGreaterThanOrEqual(2);
  expect(focus.colour).not.toBe(surface);
});

for (const theme of ['light', 'dark'] as Theme[]) {
  test(`in ${theme}, styled storm notices keep readable severity`, async ({ page }) => {
    await openPrimitives(page, { theme });
    const feedback = page.locator('#example-feedback');
    const stack = feedback.getByRole('region', { name: 'Notifications' });
    const errorTone = theme === 'light' ? '#941e55' : '#ff9bc4';
    const rem = parseFloat(await style(page.locator('html'), 'font-size'));
    await expect(stack).toHaveCSS('max-inline-size', `${48 * rem}px`);
    expect((await style(stack, '--hielo-color-status-error')).trim()).toBe(errorTone);
    expect((await style(feedback, '--hielo-color-status-error')).trim()).not.toBe(errorTone);

    await feedback.getByRole('button', { name: 'Raise two' }).click();
    await feedback.getByRole('button', { name: 'Raise success' }).click();
    await feedback.getByRole('button', { name: 'Raise error' }).click();

    for (const severity of ['Info', 'Warning', 'Success', 'Error']) {
      const icon = stack.getByRole('img', { name: severity, exact: true }).first();
      await expect(icon).toBeVisible();
      const item = icon.locator('xpath=ancestor::li');
      const alert = item.locator('.hielo-alert');
      const surface = await style(alert, 'background-color');
      const stroke = await style(icon.locator('path').first(), 'stroke');
      const textContrast = contrast(await style(alert, 'color'), surface);
      expect(textContrast, `${severity} text`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(stroke, surface), `${severity} icon`).toBeGreaterThanOrEqual(3);
      if (severity === 'Error') expect(stroke).toBe(rgb(errorTone));
    }
  });
}

test('styled storm notices yield to forced colours and keep the error name', async ({ page }) => {
  await openPrimitives(page);
  const feedback = page.locator('#example-feedback');
  const stack = feedback.getByRole('region', { name: 'Notifications' });
  await feedback.getByRole('button', { name: 'Raise error' }).click();
  const icon = stack.getByRole('img', { name: 'Error', exact: true });
  const alert = icon.locator('xpath=ancestor::li').locator('.hielo-alert');
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  expect((await style(stack, '--hielo-color-status-error')).trim()).toBe(
    (await style(feedback, '--hielo-color-status-error')).trim(),
  );
  await expect(icon).toBeVisible();
  const surface = await style(alert, 'background-color');
  const stroke = await style(icon.locator('path').first(), 'stroke');
  expect(stroke).not.toBe(rgb('#941e55'));
  expect(contrast(stroke, surface)).toBeGreaterThanOrEqual(3);
});

test.describe('a local motion duration', () => {
  test('sets the speed of transitions while motion is allowed', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openPrimitives(page);
    await harbour(page).evaluate((element) =>
      element.style.setProperty('--hielo-motion-duration', '400ms'),
    );
    expect(await style(launch(harbour(page)), 'transition-duration')).toBe('0.4s');

    await openFileBrowser(page);
    const region = page.locator('.hielo-tree').first();
    await region.evaluate((element) =>
      element.style.setProperty('--hielo-motion-duration', '400ms'),
    );
    expect(await style(region.locator('.hielo-expand svg').first(), 'transition-duration')).toBe(
      '0.4s',
    );
  });

  test('never turns motion back on under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openPrimitives(page);
    await harbour(page).evaluate((element) =>
      element.style.setProperty('--hielo-motion-duration', '400ms'),
    );
    expect(await style(launch(harbour(page)), 'transition-duration')).toBe('0s');

    await openFileBrowser(page);
    const region = page.locator('.hielo-tree').first();
    await region.evaluate((element) =>
      element.style.setProperty('--hielo-motion-duration', '400ms'),
    );
    expect(await style(region.locator('.hielo-expand svg').first(), 'transition-duration')).toBe(
      '0s',
    );
  });
});

test('a wider focus ring stays inset on grid cells and resize handles', async ({ page }) => {
  await openTable(page);
  await page.addStyleTag({ content: ':root { --hielo-focus-ring-width: 4px; }' });
  await page.getByRole('checkbox', { name: 'Editable names' }).check();
  await page.getByRole('searchbox', { name: 'Search Objects' }).focus();
  const grid = page.getByRole('grid', { name: 'Objects' });
  for (let i = 0; i < 12; i += 1) {
    if (await grid.evaluate((element) => element.contains(document.activeElement))) break;
    await pressTab(page);
  }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  const cell = page.locator(':focus');
  await expect(cell).toHaveAttribute('role', /^(gridcell|rowheader)$/);
  expect(await ring(cell), 'the grid cell ring').toMatchObject({
    visible: true,
    style: 'solid',
    width: 4,
    offset: -4,
  });

  const handle = page.getByRole('separator', { name: 'Resize Name' });
  await handle.focus();
  expect(await ring(handle), 'the resize handle ring').toMatchObject({
    visible: true,
    style: 'solid',
    width: 4,
    offset: -4,
  });
});
