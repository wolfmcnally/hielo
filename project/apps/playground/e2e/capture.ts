import type { Page } from '@playwright/test';

/**
 * Prepares a page for a screenshot comparison: one font named first so the Linux images do not
 * depend on which font `system-ui` resolves to there (Liberation Sans, which the Playwright image
 * installs; macOS falls back to Arial), and the pointer moved off every control so no hover state
 * is captured. Baselines are per platform.
 */
export async function prepareCapture(page: Page): Promise<void> {
  await page.addStyleTag({
    content: `:root { --hielo-font-family: 'Liberation Sans', Arial, sans-serif; }
      body { font-family: var(--hielo-font-family); }`,
  });
  await page.mouse.move(0, 0);
}
