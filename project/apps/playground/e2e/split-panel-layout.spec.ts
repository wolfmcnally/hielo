import { expect, test, type Page } from '@playwright/test';

// Split panels whose layout settles on their first measurement without the browser reporting a
// resize loop. Each test opens its page at the size under test, so no earlier layout can raise or
// hide the error. The example is the playground page `#/details`.

const pageErrors = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};
// Lets a measurement that lands on the next frame, and the layout it causes, be observed.
const nextFrames = (page: Page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
const mainWidth = async (page: Page) =>
  (await page.locator('.hielo-split-panel__main').first().boundingBox())!.width;

test('a split panel first laid out in a narrow region settles without a page error', async ({
  page,
}) => {
  await page.setViewportSize({ width: 520, height: 800 });
  const errors = pageErrors(page);
  await page.goto('/#/details');
  await expect.poll(() => mainWidth(page)).toBeGreaterThanOrEqual(239);
  await nextFrames(page);
  expect(errors, 'the first layout raised a page error').toEqual([]);
});
