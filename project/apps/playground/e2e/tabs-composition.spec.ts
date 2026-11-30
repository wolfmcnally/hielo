import { expect, test } from '@playwright/test';

import { pressTab } from './fixtures';

test('tabs inside a stacked container stay inset and keep keyboard focus with their panels', async ({
  page,
}) => {
  await page.goto('/#/details');
  const stack = page.getByTestId('station-stack');
  const tablist = stack.getByRole('tablist', { name: 'Station', exact: true });
  const overview = tablist.getByRole('tab', { name: 'Overview', exact: true });
  const readings = tablist.getByRole('tab', { name: 'Readings', exact: true });
  const panels = stack.getByRole('tabpanel');
  await expect(stack.getByRole('heading', { name: 'Station details' })).toBeVisible();
  await expect(panels).toHaveCount(1);
  await expect(panels).toHaveAccessibleName('Overview');

  for (const width of [1200, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const layout = await stack.evaluate((element) => {
      const [summary, tabs] = Array.from(element.children);
      const summaryBox = summary!.getBoundingClientRect();
      const tabsBox = tabs!.getBoundingClientRect();
      const listBox = element.querySelector('[role="tablist"]')!.getBoundingClientRect();
      return {
        stacked: Math.abs(summaryBox.bottom - tabsBox.top) < 1 && summaryBox.x === tabsBox.x,
        inset: listBox.left > tabsBox.left && listBox.right < tabsBox.right,
        fits: element.scrollWidth <= element.clientWidth,
      };
    });
    expect(layout, `stack at ${width}px`).toEqual({ stacked: true, inset: true, fits: true });
  }

  await expect(tablist.getByRole('tab', { name: 'Metrics', exact: true })).toBeDisabled();
  await overview.focus();
  await page.keyboard.press('ArrowRight');
  await expect(readings).toBeFocused();
  await expect(overview).toHaveAttribute('aria-selected', 'true');
  await expect(panels).toHaveAccessibleName('Overview');
  await page.keyboard.press('Enter');
  await expect(readings).toHaveAttribute('aria-selected', 'true');
  await expect(panels).toHaveCount(1);
  await expect(panels).toHaveAccessibleName('Readings');
  await expect(panels).toHaveText('No events.');
  await pressTab(page);
  await expect(panels).toBeFocused();
});
