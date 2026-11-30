import { expect, test, type Locator } from '@playwright/test';

import { openPrimitives } from './fixtures';

// EmptyState's decorative icon: whether the state's styles reach the SVG shows only in a browser.

const colour = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).color);

for (const theme of ['light', 'dark'] as const) {
  test(`an empty state's icon is large, secondary and hidden in ${theme}`, async ({ page }) => {
    await openPrimitives(page, { theme });
    const state = page.locator('#example-status .hielo-empty-state');
    const icon = state.locator('svg.hielo-state__icon');
    const heading = state.getByRole('heading', { name: 'No stations' });
    const description = state.locator('p.hielo-state__description');
    await expect(heading).toBeVisible();
    await expect(state.getByRole('img')).toHaveCount(0);
    const secondary = await colour(description);
    expect(await colour(heading), 'the heading uses the secondary colour').not.toBe(secondary);
    await expect(icon).toHaveCSS('color', secondary);
    const fontSize = await heading.evaluate((element) =>
      parseFloat(getComputedStyle(element).fontSize),
    );
    expect((await icon.boundingBox())?.height ?? 0).toBeGreaterThan(fontSize);
  });
}

test("under forced colours an empty state's icon takes the system text colour", async ({
  page,
}) => {
  // Chromium keeps an SVG's own colour under forced colours and WebKit emulates only the query;
  // Firefox forces the SVG itself. The reference is the forced heading.
  await openPrimitives(page);
  const state = page.locator('#example-status .hielo-empty-state');
  const secondary = await colour(state.locator('p.hielo-state__description'));
  await page.emulateMedia({ forcedColors: 'active' });
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  const text = await colour(state.getByRole('heading', { name: 'No stations' }));
  expect(text, 'the system text colour is the secondary colour').not.toBe(secondary);
  await expect(state.locator('svg.hielo-state__icon path').first()).toHaveCSS('stroke', text);
});
