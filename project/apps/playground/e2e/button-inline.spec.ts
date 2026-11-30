import { expect, test } from '@playwright/test';
import { openPrimitives, pressTab, wordLines } from './fixtures';

test('compact inline actions retain button and link behavior in a narrow column', async ({
  page,
}) => {
  await openPrimitives(page);
  const example = page.getByRole('region', { name: 'Button', exact: true });
  const refresh = example.getByRole('button', { name: 'Refresh report preview', exact: true });
  const settings = example.getByRole('button', { name: 'Settings', exact: true });
  const linkName = 'responsive layout and spacing examples';
  const link = example.getByRole('link', { name: linkName, exact: true });

  const compact = (await refresh.boundingBox())!;
  const comfortable = (await settings.boundingBox())!;
  expect(compact.height).toBeLessThan(comfortable.height);
  expect(compact.height).toBeGreaterThanOrEqual(24);
  expect(Math.abs(compact.width - compact.height)).toBeLessThanOrEqual(1);
  await expect(refresh.locator('svg')).toHaveAttribute('aria-hidden', 'true');
  expect(await wordLines(link, linkName)).toBeGreaterThan(1);

  await link.focus();
  await pressTab(page, { shift: true });
  await expect(refresh).toBeFocused();
  await expect(refresh).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Space');
  await expect(example.getByTestId('previews')).toHaveText('1');

  await pressTab(page);
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS('outline-style', 'solid');
  await expect(link).toHaveAttribute('href', '#/primitives/layout');
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/#\/primitives$/);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/primitives\/layout$/);
});

test('a primary-styled Link opens the station page and keeps native link behavior', async ({
  page,
}) => {
  await openPrimitives(page);
  const example = page.getByRole('region', { name: 'Button', exact: true });
  const stationLink = example.getByRole('link', { name: 'View weather stations', exact: true });
  const save = example.getByRole('button', { name: 'Save', exact: true });
  const stations = page.getByRole('heading', { level: 1, name: 'Weather stations', exact: true });

  await expect(stationLink).toHaveAttribute('href', '#/details');
  await expect(
    example.getByRole('button', { name: 'View weather stations', exact: true }),
  ).toHaveCount(0);
  await page.mouse.move(0, 0);
  const buttonBackground = await save.evaluate(
    (button) => getComputedStyle(button).backgroundColor,
  );
  const buttonHeight = await save.evaluate((button) => getComputedStyle(button).height);
  await expect(stationLink).toHaveCSS('background-color', buttonBackground);
  await expect(stationLink).toHaveCSS('height', buttonHeight);

  await stationLink.click();
  await expect(page).toHaveURL(/#\/details$/);
  await expect(stations).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/primitives$/);

  await example.getByRole('link', { name: 'responsive layout and spacing examples' }).focus();
  await pressTab(page);
  await expect(stationLink).toBeFocused();
  await expect(stationLink).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/#\/primitives$/);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/details$/);
  await expect(stations).toBeVisible();
});
