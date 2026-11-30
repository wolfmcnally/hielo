import { expect, test } from '@playwright/test';

import { tabKey } from './fixtures';

test('page and panel layouts preserve independent native forms', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.goto('/#/primitives/forms');

  const pageLayout = page.getByTestId('page-form-layout');
  const embeddedLayout = page.getByTestId('embedded-form-layout');
  const pageForm = pageLayout.getByRole('form', { name: 'Page settings' });
  const panelForm = embeddedLayout.getByRole('form', { name: 'Panel settings' });
  const pageName = pageForm.getByRole('textbox', { name: 'Name' });
  const panelName = panelForm.getByRole('textbox', { name: 'Name' });
  const pageResult = pageLayout.locator('output');
  const panelResult = embeddedLayout.locator('output');

  await expect(
    pageLayout.locator(':scope > .hielo-content-layout__header').getByRole('heading'),
  ).toHaveText('Page settings');
  await expect(
    embeddedLayout.locator(':scope > .hielo-container__header').getByRole('heading'),
  ).toHaveText('Panel settings');
  await expect(pageLayout.locator(':scope > .hielo-content-layout__body > form')).toHaveCount(1);
  await expect(embeddedLayout.locator(':scope > .hielo-container__body > form')).toHaveCount(1);

  const pageWidth = (await pageForm.boundingBox())!.width;
  const widthCap = await page.evaluate(
    () => 32 * parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
  expect(pageWidth).toBeCloseTo(widthCap);
  const panelBox = (await embeddedLayout.boundingBox())!;
  const panelFormBox = (await panelForm.boundingBox())!;
  expect(panelFormBox.x).toBeGreaterThan(panelBox.x);
  expect(panelFormBox.x + panelFormBox.width).toBeLessThan(panelBox.x + panelBox.width);

  await pageName.fill('page-name');
  await pageName.press('Enter');
  await expect(pageResult).toHaveText('page-name');
  await expect(panelResult).toBeEmpty();

  await page.setViewportSize({ width: 360, height: 800 });
  expect((await pageForm.boundingBox())!.width).toBeLessThan(pageWidth);
  await panelForm.evaluate((form) => {
    form.addEventListener('submit', () => form.setAttribute('data-proof-submit', 'true'));
  });
  await panelName.press('Enter');
  await expect(panelForm).not.toHaveAttribute('data-proof-submit', 'true');
  expect(await panelName.evaluate((input: HTMLInputElement) => input.validity.valueMissing)).toBe(
    true,
  );
  await expect(panelResult).toBeEmpty();
  await panelName.fill('panel-name');
  const save = panelForm.getByRole('button', { name: 'Save settings' });
  await panelName.press(tabKey(page));
  await expect(save).toBeFocused();
  await save.click();
  await expect(panelForm).toHaveAttribute('data-proof-submit', 'true');
  await expect(panelResult).toHaveText('panel-name');
  await expect(pageResult).toHaveText('page-name');
});
