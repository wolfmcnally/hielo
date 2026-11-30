import { expect, test } from '@playwright/test';

import { clickFocusesButtons, pressTab, tabKey } from './fixtures';

// The premise of the keyboard helpers, on a bare page in each engine and platform: the key
// `tabKey` names reaches a button after a text field, plain Tab does not in WebKit on macOS
// (the reason the helper exists there), and a click focuses a button exactly where
// `clickFocusesButtons` says it does.
const PAGE = '<input aria-label="Field" /><button>Button</button><a href="#end">Link</a>';

test('the sequential-focus key reaches the button after a text field', async ({ page }) => {
  await page.setContent(PAGE);
  await page.getByLabel('Field').focus();
  await pressTab(page);
  await expect(page.getByRole('button', { name: 'Button' })).toBeFocused();
  await pressTab(page);
  await expect(page.getByRole('link', { name: 'Link' })).toBeFocused();
  await pressTab(page, { shift: true });
  await expect(page.getByRole('button', { name: 'Button' })).toBeFocused();
});

test('plain Tab skips the button only where the helper uses another key', async ({ page }) => {
  await page.setContent(PAGE);
  await page.getByLabel('Field').focus();
  await page.keyboard.press('Tab');
  const reached = await page
    .getByRole('button', { name: 'Button' })
    .evaluate((button) => button === document.activeElement);
  expect(reached, `plain Tab and ${tabKey(page)} disagree with the helper`).toBe(
    tabKey(page) === 'Tab',
  );
});

test('a click focuses a button exactly where the helper says it does', async ({ page }) => {
  await page.setContent(PAGE);
  await page.getByRole('button', { name: 'Button' }).click();
  const focused = await page
    .getByRole('button', { name: 'Button' })
    .evaluate((button) => button === document.activeElement);
  expect(focused).toBe(clickFocusesButtons(page));
});
