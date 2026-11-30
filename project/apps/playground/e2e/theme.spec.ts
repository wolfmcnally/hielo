import { expect, test } from '@playwright/test';
import { expectFocus, openPrimitives, pressTab } from './fixtures';

const save = (page: import('@playwright/test').Page) =>
  page.locator('#example-button').getByRole('button', { name: 'Save', exact: true });

/** The colour a CSS system colour keyword resolves to on this page. */
const systemColour = (page: import('@playwright/test').Page, keyword: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('span');
    probe.style.color = name;
    document.body.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, keyword);

test('the theme changes rendered colours', async ({ page }) => {
  await openPrimitives(page, { theme: 'light' });
  const light = await save(page).evaluate((b) => getComputedStyle(b).backgroundColor);
  await openPrimitives(page, { theme: 'dark' });
  // Colours transition, so wait for the change to land.
  await expect
    .poll(() => save(page).evaluate((b) => getComputedStyle(b).backgroundColor))
    .not.toBe(light);
});

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the server-rendered form applies default and nested themes on the initial response', async ({
    page,
  }) => {
    const station = page.getByRole('textbox', { name: 'Station', exact: true });
    const addStation = page.getByRole('button', { name: 'Add station', exact: true });

    await page.goto('/forms.html');
    await expect(addStation, 'the unthemed host paints the light button accent').toHaveCSS(
      'background-color',
      'rgb(10, 107, 179)',
    );

    // Set only theme attributes in the response. Keep the built form, stylesheet and CSP.
    await page.route('**/forms.html', async (route) => {
      const response = await route.fetch();
      const body = (await response.text())
        .replace('<main id="app">', '<main id="app" data-hielo-theme="dark">')
        .replace(
          '<div class="hielo-form__actions',
          '<div data-hielo-theme="light" class="hielo-form__actions',
        );
      await route.fulfill({ response, body });
    });
    await page.goto('/forms.html');
    await expect(station, 'the explicit dark host paints the SSR input background').toHaveCSS(
      'background-color',
      'rgb(14, 22, 32)',
    );
    await expect(addStation, 'the nested light host restores the light button accent').toHaveCSS(
      'background-color',
      'rgb(10, 107, 179)',
    );
  });
});

test('compact density lowers a button', async ({ page }) => {
  await openPrimitives(page, { density: 'comfortable' });
  const comfortable = (await save(page).boundingBox())!.height;
  await openPrimitives(page, { density: 'compact' });
  const compact = (await save(page).boundingBox())!.height;
  expect(compact).toBeLessThan(comfortable);
});

test('under forced colours a keyboard-focused button draws its own visible outline', async ({
  page,
}) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await openPrimitives(page);
  await page.getByRole('button', { name: 'Start loading' }).focus();
  await pressTab(page, { shift: true });
  await expectFocus(page, 'button:Save');
  // The playground styles focus only for its own links and inputs, so this outline is the
  // button's own.
  const outline = await save(page).evaluate((b) => {
    const style = getComputedStyle(b);
    return {
      style: style.outlineStyle,
      width: parseFloat(style.outlineWidth),
      colour: style.outlineColor,
    };
  });
  expect(outline.style).not.toBe('none');
  expect(outline.width).toBeGreaterThan(0);
  expect(outline.colour).not.toMatch(/rgba\(.*, 0\)$|transparent/);
  // An outline is styled in normal mode too: under forced colours it is the system's.
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true);
  expect(outline.colour).toBe(await systemColour(page, 'Highlight'));
});

test('more contrast strengthens control borders', async ({ page, browser }) => {
  // The contrast between a control's border and the surface behind it, from computed colours.
  const contrast = (on: import('@playwright/test').Page) =>
    save(on).evaluate((b) => {
      const box = b.nextElementSibling as HTMLElement;
      const rgb = (colour: string) => (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const luminance = (colour: string) => {
        const [r, g, bl] = rgb(colour).map((value) => {
          const c = value / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
      };
      let surface: Element | null = box.parentElement;
      while (
        surface &&
        /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(surface).backgroundColor)
      ) {
        surface = surface.parentElement;
      }
      const a = luminance(getComputedStyle(box).borderTopColor);
      const back = luminance(getComputedStyle(surface ?? document.body).backgroundColor);
      return (Math.max(a, back) + 0.05) / (Math.min(a, back) + 0.05);
    });
  await openPrimitives(page);
  const normal = await contrast(page);
  // A page made with the preference, not one switched to it: Firefox reports a later
  // emulateMedia change to matchMedia but does not reapply the stylesheet's media rules.
  const context = await browser.newContext({ contrast: 'more' });
  const more = await context.newPage();
  await openPrimitives(more);
  expect(await more.evaluate(() => matchMedia('(prefers-contrast: more)').matches)).toBe(true);
  expect(await contrast(more), 'more contrast did not raise the border contrast').toBeGreaterThan(
    normal,
  );
  await context.close();
});

test('under reduced motion the spinner stands still and stays visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openPrimitives(page);
  const spinner = page.locator('.hielo-loading-state .hielo-spinner');
  await expect(spinner).toBeVisible();
  expect(await spinner.evaluate((s) => getComputedStyle(s).animationName)).toBe('none');
});

test('the settings bar keeps one theme and density across every page', async ({ page }) => {
  await openPrimitives(page, { theme: 'dark', density: 'compact' });
  // The pages that once had their own appearance controls.
  const routes: [string, string][] = [
    ['#/table', 'Objects table'],
    ['#/table/custom', 'Custom objects table'],
    ['#/files', 'File browser'],
    ['#/scale', 'Large collections'],
    ['#/', 'Hielo playground'],
  ];
  for (const [route, heading] of routes) {
    await page.evaluate((hash) => (location.hash = hash), route);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Dark', exact: true })).toHaveCount(1);
    await expect(page.locator('html'), `${route} changed the theme`).toHaveAttribute(
      'data-hielo-theme',
      'dark',
    );
    await expect(page.locator('html'), `${route} changed the density`).toHaveAttribute(
      'data-hielo-density',
      'compact',
    );
  }
});
