import { expect, test } from '@playwright/test';

import { openPrimitives, forcesColors, NO_FORCED_COLOURS } from './fixtures';

const presentations = [
  { theme: 'light', forcedColors: 'none', fill: 'rgb(99, 53, 138)' },
  { theme: 'dark', forcedColors: 'none', fill: 'rgb(217, 181, 245)' },
  { theme: 'light', forcedColors: 'active', fill: null },
] as const;

for (const { theme, forcedColors, fill } of presentations) {
  test(`the authored Draft badge stays readable in ${theme} with forced colors ${forcedColors}`, async ({
    page,
  }) => {
    test.skip(forcedColors === 'active' && !forcesColors(page), NO_FORCED_COLOURS);
    await page.emulateMedia({ forcedColors });
    await openPrimitives(page, { theme });

    const badge = page.locator('#feedback-draft-badge');
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText('Draft');

    const { background, border, contrast, forced } = await badge.evaluate((element) => {
      const style = getComputedStyle(element);
      const luminance = (rgb: string) => {
        const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(rgb);
        if (!channels) throw new Error(`Expected an opaque computed RGB color, received ${rgb}`);
        const linear = (channel: string) => {
          const value = Number(channel) / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        };
        const [, red, green, blue] = channels;
        return 0.2126 * linear(red!) + 0.7152 * linear(green!) + 0.0722 * linear(blue!);
      };

      const foreground = luminance(style.color);
      const background = luminance(style.backgroundColor);
      return {
        background: style.backgroundColor,
        border: style.borderTopColor,
        contrast:
          (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05),
        forced: matchMedia('(forced-colors: active)').matches,
      };
    });

    expect(forced).toBe(forcedColors === 'active');
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    if (fill) {
      expect(background).toBe(fill);
      expect(border).toBe(fill);
    } else {
      await expect(badge).toHaveCSS('forced-color-adjust', 'auto');
      expect(background).not.toBe(presentations[0].fill);
    }
  });
}
