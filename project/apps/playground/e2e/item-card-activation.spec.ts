import { expect, test } from '@playwright/test';

import { clickFocusesButtons, pressTab } from './fixtures';

test('standalone ItemCard opens once per activation and leaves its controls independent', async ({
  page,
}) => {
  const reportName = 'report-001.csv';
  const dialog = page.getByRole('dialog', { name: `Opened ${reportName}` });
  const standalone = page.getByRole('region', { name: 'One item card' });
  const card = standalone.getByRole('article', { name: reportName });
  const title = card.getByRole('button', { name: reportName });
  const note = card.getByText('Generated from the object inventory.');
  const pin = card.getByRole('checkbox', { name: `Pin ${reportName}` });

  await page.goto('/#/cards');
  await note.click();
  await expect(title).toHaveCount(0);
  await expect(dialog).toBeHidden();

  await page.goto('/?item-card-activation#/cards');
  await pin.focus();
  await pressTab(page);
  await expect(title).toBeFocused();

  async function expectOpenOnce(count: number, focusReturns = true) {
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('item-card-report')).toHaveAttribute(
      'data-open-count',
      String(count),
    );
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    if (focusReturns) await expect(title).toBeFocused();
  }

  await page.keyboard.press('Enter');
  await expectOpenOnce(1);
  await page.keyboard.press('Space');
  await expectOpenOnce(2);
  await note.click();
  await expectOpenOnce(3);
  await title.click();
  // Where a click does not focus a button, it leaves no title focus for the dialog to return.
  await expectOpenOnce(4, clickFocusesButtons(page));
  await expect(pin).not.toBeChecked();

  const downloadLink = card.getByText('Download', { exact: true });
  await expect(downloadLink).toHaveRole('link');
  const [download] = await Promise.all([page.waitForEvent('download'), downloadLink.click()]);
  expect(download.suggestedFilename()).toBe(reportName);
  await expect(dialog).toBeHidden();

  await pin.click();
  await expect(pin).toBeChecked();
  await expect(dialog).toBeHidden();
  if (!clickFocusesButtons(page)) await pin.focus();
  await expect(pin).toBeFocused();
  await page.keyboard.press('Space');
  await expect(pin).not.toBeChecked();
  await expect(dialog).toBeHidden();

  await note.scrollIntoViewIfNeeded();
  const { x, y } = await note.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const firstLine = range.getClientRects()[0]!;
    return { x: firstLine.left + 2, y: firstLine.top + firstLine.height / 2 };
  });
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 45, y, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toMatch(/\S/);
  await expect(dialog).toBeHidden();

  await title.press('Enter');
  await expectOpenOnce(5);
});
