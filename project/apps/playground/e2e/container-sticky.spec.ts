import { expect, test, type Locator } from '@playwright/test';

import { openPrimitives, pressTab } from './fixtures';

async function headerGap(port: Locator) {
  return port.evaluate((element) => {
    const header = element.querySelector('.hielo-container__header')!;
    return (
      header.getBoundingClientRect().top - element.getBoundingClientRect().top - element.clientTop
    );
  });
}

test('the complete Container header pins to its own scrollport and exposes covered keyboard focus', async ({
  page,
}) => {
  await openPrimitives(page);
  const outer = page.getByTestId('container-sticky-scrollport');
  await outer.scrollIntoViewIfNeeded();
  const header = outer.locator('.hielo-container__header').first();
  const headerAction = outer.getByTestId('container-sticky-action');
  const bodyAction = outer.getByTestId('container-sticky-body-action');

  // Put the body button behind the pinned region while leaving both buttons in the scrollport.
  // A browser may leave an already in-view target covered when Tab gives it focus.
  await bodyAction.evaluate((target) => {
    const port = target.closest('[data-testid="container-sticky-scrollport"]')!;
    const desiredTop = port.getBoundingClientRect().top + port.clientTop + 32;
    port.scrollTop = target.getBoundingClientRect().top - desiredTop;
  });
  expect(await headerGap(outer)).toBeCloseTo(24, 0);
  await expect(header.getByText('Readings and access for harbour-station')).toBeVisible();
  expect(
    await headerAction.evaluate((action) => {
      const bounds = action.getBoundingClientRect();
      const hit = document.elementFromPoint(
        bounds.x + bounds.width / 2,
        bounds.y + bounds.height / 2,
      );
      return action.contains(hit);
    }),
  ).toBe(true);
  expect((await bodyAction.boundingBox())!.y).toBeLessThan(
    await header.evaluate((element) => element.getBoundingClientRect().bottom),
  );
  await headerAction.evaluate((element) => element.focus({ preventScroll: true }));
  await pressTab(page);
  await expect(bodyAction).toBeFocused();
  await expect
    .poll(async () => {
      const headerBottom = await header.evaluate(
        (element) => element.getBoundingClientRect().bottom,
      );
      return (await bodyAction.boundingBox())!.y - headerBottom;
    })
    .toBeGreaterThanOrEqual(0);

  const inner = page.getByTestId('container-sticky-nested');
  await inner.scrollIntoViewIfNeeded();
  const outerScroll = await outer.evaluate((element) => element.scrollTop);
  await inner.evaluate((element) => {
    element.scrollTop = 96;
  });
  expect(await inner.evaluate((element) => element.scrollTop)).toBeGreaterThan(80);
  expect(await headerGap(inner)).toBeCloseTo(0, 0);
  expect(await outer.evaluate((element) => element.scrollTop)).toBe(outerScroll);
});

test('a fitted Container reserves the offset and keeps its native body scroll stop', async ({
  page,
}) => {
  await openPrimitives(page);
  const fitted = page.getByTestId('container-sticky-fitted');
  await fitted.scrollIntoViewIfNeeded();
  const body = fitted.locator('.hielo-container__body');
  expect(await headerGap(fitted)).toBeCloseTo(24, 0);
  await body.focus();
  await expect(body).toBeFocused();
  await page.keyboard.press('PageDown');
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await headerGap(fitted)).toBeCloseTo(24, 0);
  await pressTab(page);
  await expect(fitted.getByRole('button', { name: 'Save policy' })).toBeFocused();
});
