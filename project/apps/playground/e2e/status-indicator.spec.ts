import { expect, test, type Locator } from '@playwright/test';

import { openPrimitives, wordLines } from './fixtures';

for (const theme of ['light', 'dark'] as const) {
  test(`status tones color text and icons without changing the state in ${theme}`, async ({
    page,
  }) => {
    await openPrimitives(page, { theme });
    const section = page.locator('#example-status');
    const warning = section.getByText('warning', { exact: true });
    const waiting = section.getByText('Waiting for approval', { exact: true });
    const fetching = section.getByText('Fetching resources', { exact: true });
    const pendingIcon = section.getByRole('img', { name: 'Pending state' });
    const loadingIcon = section.getByRole('img', { name: 'Loading state' });
    const emphasize = section.getByRole('checkbox', { name: 'Emphasize waiting states' });
    const color = (locator: Locator) =>
      locator.evaluate((element) => getComputedStyle(element).color);
    const warningColor = await color(warning);
    const pendingDefault = await color(waiting);
    const loadingDefault = await color(fetching);
    const originalGlyph = await pendingIcon.innerHTML();
    expect(pendingDefault).not.toBe(warningColor);
    expect(loadingDefault).not.toBe(warningColor);

    await emphasize.check();
    await expect(waiting).toHaveCSS('color', warningColor);
    await expect(fetching).toHaveCSS('color', warningColor);
    await expect(pendingIcon).toHaveCSS('color', warningColor);
    await expect(loadingIcon.locator('path')).toHaveCSS('stroke', warningColor);
    expect(await pendingIcon.innerHTML()).toBe(originalGlyph);

    await emphasize.uncheck();
    await expect(waiting).toHaveCSS('color', pendingDefault);
    await expect(fetching).toHaveCSS('color', loadingDefault);
    await expect(loadingIcon.locator('path')).toHaveCSS('stroke', loadingDefault);
  });
}

test('status text wraps within an activity column and beside a fixed-width sibling', async ({
  page,
}) => {
  await openPrimitives(page);
  const waiting = page.locator('#example-status .hielo-status', {
    hasText: 'Waiting for approval',
  });
  const cueWidth = (await waiting.getByRole('img', { name: 'Pending state' }).boundingBox())!.width;
  const identifier = 'ERR_CONNECTION_TIMED_OUT_2026';

  // Keep the live indicator's scoped styles and named cue while changing its layout and text.
  await waiting.evaluate((indicator, identifier) => {
    const section = indicator.closest('#example-status')!;
    section.insertAdjacentHTML(
      'beforeend',
      `<div data-testid="activity-status-layout" style="width: 260px; overflow-x: auto">
        <table aria-label="Activity" style="width: 100%; table-layout: auto; overflow-wrap: break-word">
          <tbody>
            <tr>
              <td>supercalifragilisticexpialidocious</td>
              <td>Replicating telemetry snapshots across regional storage nodes</td>
              <td data-testid="activity-status"></td>
              <td data-testid="activity-plain">Completed</td>
            </tr>
          </tbody>
        </table>
        <div data-testid="status-flex" style="display: flex; width: 180px; gap: 8px">
          <span style="flex: 0 0 84px">Job details</span>
        </div>
        <div data-testid="status-fixed" style="width: 88px"></div>
        <div data-testid="status-truncate" style="width: 88px"></div>
      </div>`,
    );
    const layout = section.lastElementChild!;
    for (const [slot, text] of [
      ['activity-status', 'Completed'],
      ['status-flex', identifier],
      ['status-fixed', identifier],
      ['status-truncate', 'Waiting for approval'],
    ] as const) {
      const status = indicator.cloneNode(true) as HTMLElement;
      status.querySelector('.hielo-status__text')!.textContent = text;
      if (slot === 'status-truncate') status.classList.add('hielo-status--truncate');
      layout.querySelector(`[data-testid="${slot}"]`)!.append(status);
    }
  }, identifier);

  const layout = page.getByTestId('activity-status-layout');
  const flex = layout.getByTestId('status-flex');
  const flexStatus = flex.locator('.hielo-status');
  const cue = flexStatus.getByRole('img', { name: 'Pending state' });
  await expect(cue).toBeVisible();
  await expect(flexStatus).toHaveText(identifier);
  const flexGeometry = await flex.evaluate((row) => {
    const [sibling, status] = row.children;
    if (!sibling || !status) throw new Error('Expected a sibling and status in the flex fixture');
    const [icon, text] = status.children;
    if (!icon || !text) throw new Error('Expected a cue and text in the status fixture');
    const hostBox = row.getBoundingClientRect();
    const siblingBox = sibling.getBoundingClientRect();
    const statusBox = status.getBoundingClientRect();
    const iconBox = icon.getBoundingClientRect();
    return {
      hostFits: row.scrollWidth === row.clientWidth,
      siblingFits: siblingBox.left === hostBox.left && siblingBox.width === 84,
      statusFits: statusBox.left >= siblingBox.right + 8 && statusBox.right <= hostBox.right,
      cueFits: iconBox.left >= statusBox.left && iconBox.right <= statusBox.right,
      cueWidth: iconBox.width,
      textFits: text.scrollWidth === text.clientWidth,
    };
  });
  expect(flexGeometry).toEqual({
    hostFits: true,
    siblingFits: true,
    statusFits: true,
    cueFits: true,
    cueWidth,
    textFits: true,
  });
  expect(await wordLines(flexStatus, identifier)).toBeGreaterThan(1);

  const fixed = layout.getByTestId('status-fixed');
  expect(await fixed.evaluate((host) => host.scrollWidth - host.clientWidth)).toBe(0);
  expect(await wordLines(fixed, identifier)).toBeGreaterThan(1);

  const truncate = layout.getByTestId('status-truncate');
  const truncatedText = truncate.locator('.hielo-status__text');
  await expect(truncatedText).toHaveText('Waiting for approval');
  await expect(truncatedText).toHaveCSS('text-overflow', 'ellipsis');
  expect(await truncatedText.evaluate((text) => text.scrollWidth > text.clientWidth)).toBe(true);
  expect(await wordLines(truncate, 'Waiting for approval')).toBe(1);

  expect(await wordLines(layout.getByTestId('activity-plain'), 'Completed')).toBe(1);
  expect(
    await wordLines(layout.getByTestId('activity-status'), 'Completed'),
    'the activity column breaks an ordinary status word',
  ).toBe(1);
});
