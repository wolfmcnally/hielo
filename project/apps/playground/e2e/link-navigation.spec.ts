import { expect, test, type Locator } from '@playwright/test';

const stationsName = 'Stations in the northern network';
const baseRoute = /#\/details$/;
const stationsRoute = /#\/details\/network\/stations$/;

async function observeClick(link: Locator) {
  await link.evaluate((anchor) => {
    anchor.removeAttribute('data-click-canceled');
    window.addEventListener(
      'click',
      (event) => {
        anchor.setAttribute('data-click-canceled', String(event.defaultPrevented));
      },
      { once: true },
    );
  });
}

test('the app can intercept Link and visible breadcrumb activations while keeping href', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  const breadcrumbs = page.getByRole('navigation', { name: 'Breadcrumbs' });
  const standalone = page
    .getByRole('link', { name: stationsName, exact: true })
    .and(page.locator('.details-frame a:not(nav a)'));
  const visibleCrumb = breadcrumbs.getByRole('link', { name: stationsName, exact: true });

  await page.goto('/#/details');
  for (const link of [standalone, visibleCrumb]) {
    await expect(link).toHaveAttribute('href', '#/details/network/stations');
    await observeClick(link);
    await link.click();
    await expect(link).toHaveAttribute('data-click-canceled', 'true');
    await expect(page).toHaveURL(stationsRoute);
    await page.goBack();
    await expect(page).toHaveURL(baseRoute);

    await observeClick(link);
    await link.press('Enter');
    await expect(link).toHaveAttribute('data-click-canceled', 'true');
    await expect(page).toHaveURL(stationsRoute);
    await page.goBack();
    await expect(page).toHaveURL(baseRoute);
  }

  // Give the standalone Link an href outside the app handler's route.
  await standalone.evaluate((anchor) => anchor.setAttribute('href', '#/details/network'));
  await observeClick(standalone);
  await standalone.click();
  await expect(standalone).toHaveAttribute('data-click-canceled', 'false');
  await expect(page).toHaveURL(/#\/details\/network$/);
  await page.goBack();
  await expect(page).toHaveURL(baseRoute);

  const native = breadcrumbs.getByRole('link', { name: 'Network', exact: true });
  await observeClick(native);
  await native.click();
  await expect(native).toHaveAttribute('data-click-canceled', 'false');
  await expect(page).toHaveURL(/#\/details\/network$/);
});

test('modifier and non-primary activations remain available to the browser', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await page.goto('/#/details');
  const links = page.getByRole('link', { name: stationsName, exact: true });
  await expect(links).toHaveCount(2);

  for (const link of await links.all()) {
    for (const init of [
      { altKey: true },
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { button: 1 },
      { button: 2 },
    ]) {
      const canceled = await link.evaluate((anchor, init) => {
        let canceled: boolean | undefined;
        window.addEventListener(
          'click',
          (event) => {
            canceled = event.defaultPrevented;
            // Browser actions for these synthetic events vary by platform.
            event.preventDefault();
          },
          { once: true },
        );
        anchor.dispatchEvent(new MouseEvent('click', { ...init, bubbles: true, cancelable: true }));
        return canceled;
      }, init);
      expect(canceled, JSON.stringify(init)).toBe(false);
      await expect(page).toHaveURL(baseRoute);
    }

    await link.evaluate((anchor) => {
      anchor.addEventListener('click', (event) => event.preventDefault(), {
        capture: true,
        once: true,
      });
    });
    await link.click();
    await expect(page).toHaveURL(baseRoute);
  }
});

test('an overflow breadcrumb can be intercepted with Enter', async ({ page }) => {
  await page.goto('/#/details');
  await page.locator('.details-frame').evaluate((frame) => {
    (frame as HTMLElement).style.width = '300px';
  });
  await page.getByRole('button', { name: 'Show path' }).press('Enter');
  const overflow = page.getByRole('dialog', { name: 'Show path' });
  const link = overflow.getByRole('link', { name: stationsName, exact: true });
  await observeClick(link);
  await link.press('Enter');
  await expect(link).toHaveAttribute('data-click-canceled', 'true');
  await expect(page).toHaveURL(stationsRoute);
});
