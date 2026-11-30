import { expect, test, type Locator } from '@playwright/test';

import { openPrimitives } from './fixtures';

/** The computed colour a CSS colour value resolves to inside `host`. */
const resolvedColour = (host: Locator, value: string) =>
  host.evaluate((element, colour) => {
    const probe = document.createElement('span');
    probe.style.color = colour;
    element.append(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    return resolved;
  }, value);

// Icon, IconProvider and Spinner in a real browser: the provider's glyph swaps when its set
// changes after mount, and the accessibility tree holds the named icons and only those. The
// example is on the primitives page.

test('a provider swaps its glyph in place when its set changes', async ({ page }) => {
  // The server tests render each set once; a resolver captured at mount would keep the first.
  await openPrimitives(page);
  const icon = page.getByTestId('provided-icon').getByRole('img', { name: 'Refresh symbol' });
  await expect(icon.locator('path')).toHaveAttribute('d', 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5');
  await expect(icon.locator('circle')).toHaveCount(0);
  const pin = page.getByTestId('provided-pin');
  const pinPath = pin.locator('svg[aria-hidden="true"] path');
  await expect(pinPath).toHaveAttribute('d', 'M8 9.5V14.5');
  await expect(pin).toHaveText('Pinned');
  await page.getByRole('checkbox', { name: 'Use alternate glyphs' }).check();
  await expect(icon.locator('circle'), 'the provider kept its first set').toHaveAttribute('r', '5');
  await expect(icon.locator('path')).toHaveCount(0);
  await expect(pinPath).toHaveAttribute('d', 'M8 9.5V14.5');
  await page.getByRole('checkbox', { name: 'Use alternate glyphs' }).uncheck();
  await expect(icon.locator('path')).toHaveCount(1);
});

test('draws the documented custom pin as a structured glyph', async ({ page }) => {
  await openPrimitives(page);
  const section = page.locator('#example-icons');
  const pin = section.getByRole('img', { name: 'Pinned', exact: true }).and(section.locator('svg'));

  await expect(pin).toBeVisible();
  await expect(pin).toHaveAttribute('viewBox', '0 0 16 16');
  expect(
    await pin.locator(':scope > *').evaluateAll((shapes) => shapes.map((shape) => shape.localName)),
  ).toEqual(['circle', 'path']);

  const circle = pin.locator('circle');
  await expect(circle).toHaveAttribute('cx', '8');
  await expect(circle).toHaveAttribute('cy', '6');
  await expect(circle).toHaveAttribute('r', '3.5');
  const stem = pin.locator('path');
  await expect(stem).toHaveAttribute('d', 'M8 9.5V14.5');

  const text = await pin.evaluate((svg) => getComputedStyle(svg.parentElement!).color);
  await expect(circle).toHaveCSS('stroke', text);
  await expect(stem).toHaveCSS('stroke', text);
});

test('named icons and spinners are images; decorative ones are hidden', async ({ page }) => {
  // A graphic both named and hidden, or decorative yet exposed, reads wrongly to assistive
  // technology; only the browser's accessibility tree shows which one it is.
  await openPrimitives(page);
  const section = page.locator('#example-icons');
  const named = await section
    .getByRole('img')
    .evaluateAll((images) =>
      images.map((image) => image.getAttribute('aria-label') ?? image.getAttribute('alt')),
    );
  const hidden = section.locator('svg[aria-hidden="true"]');
  // One comparison, so a change to either the named or the hidden set shows in full.
  expect({ named, hidden: await hidden.count() }).toEqual({
    named: [
      'Refresh symbol',
      'Settings',
      'Quota nearly reached',
      'Refresh symbol',
      'Pinned',
      'Pinned',
      'Loading reports',
    ],
    hidden: 5,
  });
  expect(
    await hidden.evaluateAll(
      (svgs) =>
        svgs.filter((svg) => svg.hasAttribute('role') || svg.hasAttribute('aria-label')).length,
    ),
    'a decorative graphic carries a role or a name',
  ).toBe(0);
});

for (const theme of ['light', 'dark'] as const) {
  test(`a toned icon is drawn in its status colour, not the text colour, in ${theme}`, async ({
    page,
  }) => {
    // Only a browser resolves the scoped class to the theme token; a wrong token name or a
    // dropped rule falls back to the inherited text colour without any server-side trace.
    await openPrimitives(page, { theme });
    const section = page.locator('#example-icons');
    const toned = section.getByRole('img', { name: 'Quota nearly reached' });
    const warning = await resolvedColour(section, 'var(--hielo-color-status-warning)');
    const text = await page
      .getByTestId('untoned-icon')
      .evaluate((element) => getComputedStyle(element).color);
    expect(text, 'the theme gives warning the text colour').not.toBe(warning);
    await expect(toned.locator('path').first()).toHaveCSS('stroke', warning);
  });
}

test('under forced colours a toned icon gives up its tone and keeps its name', async ({ page }) => {
  // The tone is authored colour; the system's colours must replace it. Chromium keeps a colour
  // set on an SVG itself under forced colours, so the icon has to drop it. The reference is the
  // surrounding HTML text, which the engine forces (WebKit emulates only the query).
  // Resolve the token first: under forced colours every probe's colour is forced too.
  await openPrimitives(page);
  const section = page.locator('#example-icons');
  const toned = section.getByRole('img', { name: 'Quota nearly reached' });
  const warning = await resolvedColour(section, 'var(--hielo-color-status-warning)');
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const text = await page
    .getByTestId('untoned-icon')
    .evaluate((element) => getComputedStyle(element).color);
  expect(text, 'the surrounding text colour is the warning token').not.toBe(warning);
  await expect(toned.locator('path').first()).toHaveCSS('stroke', text);
});

test('image-file icons use native naming and leave a decorative image unnamed', async ({
  page,
}) => {
  await openPrimitives(page);
  const named = page.getByTestId('named-external-icon');
  const decorative = page.getByTestId('decorative-external-icon');
  const image = named.getByRole('img', { name: 'Pinned', exact: true });
  await expect(image).toHaveJSProperty('naturalWidth', 16);
  await expect(decorative.locator('img')).toHaveJSProperty('naturalWidth', 16);
  await expect(decorative.locator('img')).toHaveAttribute('alt', '');
  await expect(decorative.getByRole('img')).toHaveCount(0);
  await expect(decorative).toHaveText('Pinned');
});

test('a failed image-file icon keeps its meaning without a broken image', async ({ page }) => {
  await page.route('**/parity-external-pin.png', (route) => route.abort());
  await openPrimitives(page);
  const named = page.getByTestId('named-external-icon');
  const decorative = page.getByTestId('decorative-external-icon');
  for (const example of [named, decorative]) {
    await expect(example.locator('img')).toHaveCount(0);
    await expect(example).toHaveText('Pinned');
  }
});
