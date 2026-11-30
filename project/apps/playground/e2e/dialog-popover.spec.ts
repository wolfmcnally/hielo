import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  clickFocusesButtons,
  expectFocus,
  focused,
  openPrimitives,
  pressTab,
  tabKey,
} from './fixtures';

test.beforeEach(async ({ page }) => {
  await openPrimitives(page);
});

const renameButton = (page: Page) => page.getByRole('button', { name: 'Rename', exact: true });
const rename = (page: Page) => page.getByRole('dialog', { name: 'Rename folder' });
const dismissals = (page: Page) => page.getByTestId('dismissals');

// Arms a listener for a dialog's native close event, which arrives after the dialog hides; the
// component reports and restores focus from that event. The returned function waits until the
// event has been handled.
async function closeHandled(dialog: Locator): Promise<() => Promise<void>> {
  await dialog.evaluate((element) => {
    (window as unknown as { hieloClosed: Promise<void> }).hieloClosed = new Promise<void>(
      (resolve) => element.addEventListener('close', () => setTimeout(resolve, 0), { once: true }),
    );
  });
  return () =>
    dialog.page().evaluate(() => (window as unknown as { hieloClosed: Promise<void> }).hieloClosed);
}

// The page behind a modal is inert: Tab cycles through the dialog and may pass through the
// browser's own interface (the document), but never reaches page content.
test('opening focuses the autofocus field, and Tab never leaves for the page', async ({ page }) => {
  await renameButton(page).click();
  await expectFocus(page, 'input:reports');
  const insideOrBrowser = () =>
    rename(page).evaluate(
      (d) => d.contains(document.activeElement) || document.activeElement === document.body,
    );
  for (const key of [tabKey(page), tabKey(page, { shift: true })]) {
    for (let i = 0; i < 8; i += 1) {
      await page.keyboard.press(key);
      expect(await insideOrBrowser()).toBe(true);
    }
  }
});

test('without autofocus, opening focuses the close button', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete q2.csv' }).click();
  await expectFocus(page, 'button:Close');
});

for (const [name, reason, close] of [
  ['Escape', 'escape', (page: Page) => page.keyboard.press('Escape')],
  [
    'the close button',
    'close-button',
    (page: Page) => rename(page).getByRole('button', { name: 'Close', exact: true }).click(),
  ],
  ['a backdrop click', 'backdrop', (page: Page) => page.mouse.click(5, 5)],
] as const) {
  test(`${name} reports its reason exactly once and returns focus`, async ({ page }) => {
    // Opened from the keyboard, so the opener holds focus in every engine: a click does not
    // focus a button in Safari on macOS, where the dialog would then restore focus to the page.
    await renameButton(page).focus();
    await page.keyboard.press('Enter');
    await expectFocus(page, 'input:reports');
    const handled = await closeHandled(rename(page));
    await close(page);
    await handled();
    await expect(rename(page)).toBeHidden();
    await expect(dismissals(page)).toHaveText(reason, { timeout: 0 });
    await expect(page.getByTestId('rename-open')).toHaveText('false');
    await expectFocus(page, 'button:Rename');
  });
}

test('a click on blank space inside does not close the dialog', async ({ page }) => {
  await renameButton(page).click();
  const box = (await rename(page).boundingBox())!;
  await page.mouse.click(box.x + box.width - 6, box.y + box.height / 2);
  await page.waitForTimeout(100);
  await expect(rename(page)).toBeVisible();
  await expect(dismissals(page)).toHaveText('none');
});

for (const [name, close] of [
  ['the footer', (page: Page) => rename(page).getByRole('button', { name: 'Save' }).click()],
  [
    'a method="dialog" form',
    (page: Page) => rename(page).getByRole('button', { name: 'Close with the form' }).click(),
  ],
] as const) {
  test(`closing through ${name} reports no dismissal and updates the binding`, async ({ page }) => {
    // Opened from the keyboard, so the opener holds focus in every engine: a click does not
    // focus a button in Safari on macOS, where the dialog would then restore focus to the page.
    await renameButton(page).focus();
    await page.keyboard.press('Enter');
    const handled = await closeHandled(rename(page));
    await close(page);
    await handled();
    await expect(rename(page)).toBeHidden();
    await expect(dismissals(page)).toHaveText('none', { timeout: 0 });
    await expect(page.getByTestId('rename-open')).toHaveText('false');
    await expectFocus(page, 'button:Rename');
  });
}

test('a close event never takes focus back from a control focused since', async ({ page }) => {
  await renameButton(page).click();
  const handled = await closeHandled(rename(page));
  // Close natively and move focus elsewhere in the same task, before the close event arrives.
  await rename(page).evaluate((dialog: HTMLDialogElement) => {
    dialog.close();
    (document.querySelector('a[href="#/primitives/popover"]') as HTMLElement).focus();
  });
  await handled();
  expect(await focused(page)).toBe('a:Popover');
});

test('the page does not scroll while the dialog is open', async ({ page }) => {
  await renameButton(page).click();
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
    'hidden',
  );
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe(
    'hidden',
  );
});

test('an announcement inside the dialog reaches its own live region', async ({ page }) => {
  await renameButton(page).click();
  await rename(page).getByRole('button', { name: 'Check name' }).click();
  await expect(rename(page).locator('[aria-live="polite"]')).toHaveText('reports is available');
});

test('when the opener is removed, focus falls back to the list heading', async ({ page }) => {
  await page.getByRole('button', { name: 'Delete q2.csv' }).click();
  await page
    .getByRole('dialog', { name: 'Delete file' })
    .getByRole('button', { name: 'Delete' })
    .click();
  await expect(page.getByRole('button', { name: 'Delete q2.csv' })).toHaveCount(0);
  await expectFocus(page, 'h4:Files');
});

test('requestClose() takes the Escape route: it reports escape once and returns focus', async ({
  page,
}) => {
  await renameButton(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'input:reports');
  const handled = await closeHandled(rename(page));
  await rename(page).evaluate((dialog: HTMLDialogElement) => dialog.requestClose());
  await handled();
  await expect(rename(page)).toBeHidden();
  await expect(dismissals(page), 'requestClose() was not reported as escape').toHaveText('escape', {
    timeout: 0,
  });
  await expectFocus(page, 'button:Rename');
});

// The Export report dialog refuses dismissal while its export runs, and asks before each
// enabled route closes it: with a note typed, it opens a Discard note? confirmation instead.
const exportButton = (page: Page) =>
  page.getByRole('button', { name: 'Export report', exact: true });
const exportDialog = (page: Page) =>
  page.locator('dialog', { has: page.locator('h2', { hasText: /^Export report$/ }) });
const exportClose = (page: Page) =>
  exportDialog(page)
    .locator(':scope > .hielo-dialog__panel > .hielo-dialog__header')
    .getByRole('button', { name: 'Close', exact: true });
const inExport = (page: Page, name: string) =>
  exportDialog(page).getByRole('button', { name, exact: true });
const note = (page: Page) => exportDialog(page).getByRole('textbox', { name: 'Export note' });
const discard = (page: Page) => page.getByRole('dialog', { name: 'Discard note?', exact: true });

async function openExport(page: Page) {
  // From the keyboard, so the opener holds focus in every engine.
  await exportButton(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'button:Close');
}

async function expectExport(
  page: Page,
  open: boolean,
  reported: { dismissals: string; requests: string },
  when: string,
) {
  expect(
    await exportDialog(page).evaluate((dialog: HTMLDialogElement) => dialog.open),
    `${when}: the native dialog open state is wrong`,
  ).toBe(open);
  await expect(page.getByTestId('export-open'), `${when}: the binding is wrong`).toHaveText(
    String(open),
  );
  await expect(dismissals(page), `${when}: onDismiss reported wrongly`).toHaveText(
    reported.dismissals,
  );
  await expect(
    page.getByTestId('requests'),
    `${when}: onDismissRequest was asked wrongly`,
  ).toHaveText(reported.requests);
}

const focusInsideExport = (page: Page) =>
  exportDialog(page).evaluate((dialog) => dialog.contains(document.activeElement));

async function clickCloseButton(page: Page) {
  const box = (await exportClose(page).boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

const nothing = { dismissals: 'none', requests: 'none' };

for (const [name, reason, attempt] of [
  ['a pointer click on the close button', 'close-button', clickCloseButton],
  [
    'Escape pressed twice',
    'escape',
    async (page: Page) => {
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
    },
  ],
  [
    'a held Escape',
    'escape',
    async (page: Page) => {
      await page.keyboard.down('Escape');
      await page.keyboard.down('Escape');
      await page.keyboard.up('Escape');
    },
  ],
  ['a backdrop click', 'backdrop', (page: Page) => page.mouse.click(5, 5)],
] as const) {
  test(`while busy, ${name} leaves the dialog open; once released it closes`, async ({ page }) => {
    await openExport(page);
    await inExport(page, 'Begin export').click();
    await note(page).focus();
    await expectFocus(page, 'input:');
    await attempt(page);
    await page.waitForTimeout(100);
    await expectExport(page, true, nothing, `refused by ${name}`);
    expect(await focusInsideExport(page), 'focus left the refusing dialog').toBe(true);

    await inExport(page, 'End export').click();
    await note(page).focus();
    const handled = await closeHandled(exportDialog(page));
    await attempt(page);
    // Polled first: a refusal that outlived the release never fires the close event.
    await expect
      .poll(
        () => exportDialog(page).evaluate((dialog: HTMLDialogElement) => dialog.open),
        `released, then ${name}: the dialog stayed open`,
      )
      .toBe(false);
    await handled();
    await expectExport(
      page,
      false,
      { dismissals: reason, requests: reason },
      `released, then ${name}`,
    );
    await expectFocus(page, 'button:Export report');
  });
}

test('while busy, Enter and Space on the focused close button leave the dialog open', async ({
  page,
}) => {
  await openExport(page);
  await inExport(page, 'Begin export').click();
  await exportClose(page).focus();
  await expectFocus(page, 'button:Close');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.waitForTimeout(100);
  await expectExport(page, true, nothing, 'refused by keyboard');
  await expectFocus(page, 'button:Close');
});

test('the authored close button shows the refusal while busy and drops it on release', async ({
  page,
}) => {
  await openExport(page);
  await expect(exportClose(page)).toHaveText('Close');
  await inExport(page, 'Begin export').click();
  await expect(exportClose(page), 'the busy close button is not aria-disabled').toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await expect(exportClose(page)).not.toHaveAttribute('disabled');
  await expect(
    exportClose(page),
    'the busy close button does not describe why',
  ).toHaveAccessibleDescription('The export is in progress');
  await inExport(page, 'End export').click();
  await expect(exportClose(page), 'the released close button stays disabled').not.toHaveAttribute(
    'aria-disabled',
  );
  await expect(exportClose(page)).toHaveAccessibleDescription('');
});

test('while busy, closing by code still closes and reports nothing', async ({ page }) => {
  await openExport(page);
  await inExport(page, 'Begin export').click();
  await inExport(page, 'Done').click();
  // Polled rather than awaiting the close event, which never comes if the close is refused.
  await expect
    .poll(
      () => exportDialog(page).evaluate((dialog: HTMLDialogElement) => dialog.open),
      'closing by code while busy left the dialog open',
    )
    .toBe(false);
  await expectExport(page, false, nothing, 'closed by code');
  await expectFocus(page, 'button:Export report');
});

test('while busy, requestClose() is refused like Escape', async ({ page }) => {
  await openExport(page);
  await inExport(page, 'Begin export').click();
  await exportDialog(page).evaluate((dialog: HTMLDialogElement) => dialog.requestClose());
  await page.waitForTimeout(100);
  await expectExport(page, true, nothing, 'requestClose refused');
});

for (const [name, reason, attempt] of [
  ['a pointer click on the close button', 'close-button', clickCloseButton],
  ['Escape', 'escape', (page: Page) => page.keyboard.press('Escape')],
  ['a backdrop click', 'backdrop', (page: Page) => page.mouse.click(5, 5)],
] as const) {
  test(`${name} with a note asks first: Keep stays open, Discard closes by code`, async ({
    page,
  }) => {
    await openExport(page);
    await note(page).fill('draft');
    await attempt(page);
    await expectExport(page, true, { dismissals: 'none', requests: reason }, `asked after ${name}`);
    await expect(discard(page)).toBeVisible();
    await discard(page).getByRole('button', { name: 'Keep note', exact: true }).click();
    await expect(discard(page)).toBeHidden();
    await expectExport(page, true, { dismissals: 'none', requests: reason }, 'kept');

    await note(page).focus();
    await attempt(page);
    await expect(discard(page)).toBeVisible();
    const handled = await closeHandled(exportDialog(page));
    await discard(page).getByRole('button', { name: 'Discard note', exact: true }).click();
    await handled();
    await expect(discard(page)).toBeHidden();
    await expectExport(
      page,
      false,
      { dismissals: 'none', requests: `${reason}, ${reason}` },
      'discarded',
    );
    await expect
      .poll(() => focused(page), 'discarding both dialogs lost focus')
      .toBe('button:Export report');
  });
}

const exportHelp = (page: Page) => page.getByRole('dialog', { name: 'Export help', exact: true });

test('Escape in an open inner popover closes it first; the next closes the dialog', async ({
  page,
}) => {
  await openExport(page);
  await inExport(page, 'Export help').focus();
  await page.keyboard.press('Enter');
  await expect(exportHelp(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(exportHelp(page)).toBeHidden();
  await expectExport(page, true, nothing, 'inner popover closed');
  await page.keyboard.press('Escape');
  await expectExport(page, false, { dismissals: 'escape', requests: 'escape' }, 'then the dialog');
});

test('Escape with focus moved off an open inner popover still closes the popover first', async ({
  page,
}) => {
  await openExport(page);
  await inExport(page, 'Export help').focus();
  await page.keyboard.press('Enter');
  // Its toggle event moves focus into it; move focus beside it only after that.
  await expect(exportHelp(page).getByRole('button', { name: 'Close' })).toBeFocused();
  await note(page).focus();
  await expectFocus(page, 'input:');
  await expect(exportHelp(page), 'moving focus closed the popover').toBeVisible();
  await page.keyboard.press('Escape');
  await expect(exportHelp(page)).toBeHidden();
  await page.waitForTimeout(100);
  await expectExport(page, true, nothing, 'Escape with focus beside an open popover');
});

test('Escape in an open inner menu closes it first; the next closes the dialog', async ({
  page,
}) => {
  await openExport(page);
  const format = inExport(page, 'Export format');
  await format.focus();
  await page.keyboard.press('Enter');
  await expect(format).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(format).toHaveAttribute('aria-expanded', 'false');
  await expectFocus(page, 'button:Export format');
  await expectExport(page, true, nothing, 'inner menu closed');
  await page.keyboard.press('Escape');
  await expectExport(page, false, { dismissals: 'escape', requests: 'escape' }, 'then the dialog');
});

test('Escape on the Retry of a Select list closes the list first; the next closes the dialog', async ({
  page,
}) => {
  await openExport(page);
  const destination = exportDialog(page).getByRole('combobox', {
    name: 'Export destination',
    exact: true,
  });
  await destination.focus();
  // Escape on the combobox itself closes only the list.
  await page.keyboard.press('ArrowDown');
  await expect(destination).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(destination).toHaveAttribute('aria-expanded', 'false');
  await page.waitForTimeout(100);
  await expectExport(page, true, nothing, 'Escape on the combobox');

  await page.keyboard.press('ArrowDown');
  await expect(destination).toHaveAttribute('aria-expanded', 'true');
  await pressTab(page);
  await expect(
    exportDialog(page).getByRole('button', { name: 'Retry', exact: true }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(destination, 'Escape on Retry left the list open').toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(destination, 'Escape on Retry did not return focus').toBeFocused();
  await page.waitForTimeout(100);
  await expectExport(page, true, nothing, 'Escape on Retry');

  // The very next Escape reaches the dialog.
  await page.keyboard.press('Escape');
  await expectExport(page, false, { dismissals: 'escape', requests: 'escape' }, 'then the dialog');
});

test('Escape in a populated search field of an ordinary dialog is left to the platform', async ({
  page,
  browserName,
}) => {
  await renameButton(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'input:reports');
  const search = rename(page).getByRole('searchbox', { name: 'Similar names' });
  await search.fill('q');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  if (browserName === 'webkit') {
    // WebKit does not clear a search field on Escape, so its close request dismisses.
    await expect(
      rename(page),
      'WebKit’s own Escape in a search field did not reach the ordinary dialog',
    ).toBeHidden();
    await expect(dismissals(page)).toHaveText('escape');
  } else {
    await expect(
      rename(page),
      'Escape in a populated search field closed an ordinary dialog',
    ).toBeVisible();
    await expect(search).toHaveValue('');
    await expect(dismissals(page)).toHaveText('none');
  }
});

for (const [name, attempt] of [
  [
    'pressed twice',
    async (page: Page) => {
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
    },
  ],
  [
    'held',
    async (page: Page) => {
      await page.keyboard.down('Escape');
      await page.keyboard.down('Escape');
      await page.keyboard.up('Escape');
    },
  ],
] as const) {
  test(`while busy, Escape ${name} with focus on the body leaves the dialog open`, async ({
    page,
  }) => {
    await openExport(page);
    await inExport(page, 'Begin export').click();
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await attempt(page);
    await page.waitForTimeout(100);
    await expectExport(page, true, nothing, `refused with focus on the body, Escape ${name}`);
  });
}

// A fresh page that receives no Playwright input before Escape, so no trusted activation can
// group a popover's close with the dialog's: script opens Export report and begins the export
// with element.click().
async function busyWithoutActivation(page: Page, browserName: string): Promise<Page> {
  const fresh = await page.context().newPage();
  await fresh.goto('/#/primitives');
  await fresh.evaluate(() => {
    const button = (name: string) =>
      [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)!;
    button('Export report').click();
    button('Begin export').click();
  });
  await expect
    .poll(() => exportDialog(fresh).evaluate((d: HTMLDialogElement) => d.open))
    .toBe(true);
  // Recorded, not asserted: under Playwright 1.65.1, hasBeenActive is already true on a blank
  // page before any input in all three engines, so it cannot show that none happened here.
  const activation = await fresh.evaluate(() => ({
    hasBeenActive: navigator.userActivation.hasBeenActive,
    isActive: navigator.userActivation.isActive,
  }));
  console.log(`user activation in ${browserName}: ${JSON.stringify(activation)}`);
  return fresh;
}

test('while busy, Escape beside a popover opened without activation closes only it', async ({
  page,
  browserName,
}) => {
  const fresh = await busyWithoutActivation(page, browserName);
  const id = await inExport(fresh, 'Export help').getAttribute('popovertarget');
  await fresh.evaluate((id) => document.getElementById(id!)!.showPopover(), id);
  // Its toggle event moves focus into it; move focus beside it only after that.
  await expect(exportHelp(fresh).getByRole('button', { name: 'Close' })).toBeFocused();
  await note(fresh).focus();
  await expectFocus(fresh, 'input:');
  await fresh.keyboard.press('Escape');
  await expect(exportHelp(fresh), 'Escape left the busy dialog’s popover open').toBeHidden();
  await fresh.waitForTimeout(100);
  await expectExport(fresh, true, nothing, 'busy Escape beside a popover');
});

test('while busy, Escape beside a bare popover attribute closes only that popover', async ({
  page,
  browserName,
}) => {
  const fresh = await busyWithoutActivation(page, browserName);
  await exportDialog(fresh).evaluate((dialog) => {
    const layer = document.createElement('div');
    layer.setAttribute('popover', '');
    layer.id = 'bare-layer';
    layer.textContent = 'Layer';
    dialog.append(layer);
    layer.showPopover();
  });
  await note(fresh).focus();
  await fresh.keyboard.press('Escape');
  await fresh.waitForTimeout(100);
  expect(
    await fresh.evaluate(() => document.getElementById('bare-layer')!.matches(':popover-open')),
    'Escape left the busy dialog’s bare popover open',
  ).toBe(false);
  await expectExport(fresh, true, nothing, 'busy Escape beside a bare popover');
});

// Observed, not promised: what the platform does with an ordinary dialog in the same case.
test('an ordinary dialog beside a popover opened without activation: platform record', async ({
  page,
  browserName,
}) => {
  await renameButton(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'input:reports');
  await rename(page).evaluate((dialog) => {
    const layer = document.createElement('div');
    layer.popover = 'auto';
    layer.id = 'probe-layer';
    layer.textContent = 'Layer';
    dialog.append(layer);
    layer.showPopover();
  });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const record = await page.evaluate(() => ({
    popover: document.getElementById('probe-layer')!.matches(':popover-open'),
    dialog: document.getElementById('probe-layer')!.closest('dialog')!.open,
  }));
  console.log(`platform record, ${browserName}: ${JSON.stringify(record)}`);
});

test('Escape in the nested confirmation closes only the confirmation', async ({ page }) => {
  await openExport(page);
  await note(page).fill('draft');
  await page.keyboard.press('Escape');
  const inner = discard(page);
  await expect(inner).toBeVisible();
  await expect(inner.getByRole('button', { name: 'Close', exact: true })).toHaveCount(0);
  await expectFocus(page, 'button:Keep note');
  await page.keyboard.press('Escape');
  await expect(inner, 'Escape did not close the nested confirmation').toBeHidden();
  await expectExport(page, true, { dismissals: 'none', requests: 'escape' }, 'confirmation closed');
});

test('sized nested dialogs fit a narrow viewport and keep footer actions reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openExport(page);
  const rem = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).fontSize),
  );
  const outer = exportDialog(page);
  const outerBox = (await outer.boundingBox())!;
  expect(outerBox.y).toBeCloseTo(16);
  expect(outerBox.width).toBeCloseTo(1408);
  expect(outerBox.height).toBeCloseTo(26 * rem);

  await note(page).fill('draft');
  await page.keyboard.press('Escape');
  const inner = discard(page);
  await expect(inner).toBeVisible();
  const innerBox = (await inner.boundingBox())!;
  expect(innerBox.width).toBeCloseTo(28 * rem);
  expect(innerBox.y + innerBox.height).toBeCloseTo(884);
  await expect(outer.locator(':scope > .hielo-dialog__panel > .hielo-dialog__body')).not.toHaveCSS(
    'padding-inline-start',
    '0px',
  );
  await expect(inner.locator(':scope > .hielo-dialog__panel > .hielo-dialog__body')).toHaveCSS(
    'padding',
    '0px',
  );

  await page.setViewportSize({ width: 320, height: 240 });
  await expect(page.locator('dialog:modal')).toHaveCount(2);
  await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
  for (const dialog of [outer, inner]) {
    const box = (await dialog.boundingBox())!;
    expect(box.x, 'dialog crosses the left gutter').toBeGreaterThanOrEqual(15);
    expect(box.y, 'dialog crosses the top gutter').toBeGreaterThanOrEqual(15);
    expect(box.x + box.width, 'dialog crosses the right gutter').toBeLessThanOrEqual(305);
    expect(box.y + box.height, 'dialog crosses the bottom gutter').toBeLessThanOrEqual(225);
  }
  const keepNote = inner.getByRole('button', { name: 'Keep note', exact: true });
  await expect(keepNote).toBeFocused();
  await expect(keepNote).toBeInViewport();
  await pressTab(page);
  const discardNote = inner.getByRole('button', { name: 'Discard note', exact: true });
  await expect(discardNote).toBeFocused();
  await expect(discardNote).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(inner).toBeHidden();
  await expect(note(page)).toBeFocused();
  await expect(outer).toBeVisible();

  const done = inExport(page, 'Done');
  for (let i = 0; i < 8; i += 1) {
    await pressTab(page);
    if (await done.evaluate((button) => button === document.activeElement)) {
      break;
    }
  }
  await expect(done).toBeFocused();
  await expect(done).toBeInViewport();
  expect(await outer.evaluate((dialog) => dialog.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press('Enter');
  await expect(outer).toBeHidden();
  await expect(exportButton(page)).toBeFocused();

  await openExport(page);
  await note(page).fill('');
  const handled = await closeHandled(outer);
  await page.mouse.click(5, 5);
  await handled();
  await expectExport(
    page,
    false,
    { dismissals: 'backdrop', requests: 'escape, backdrop' },
    'backdrop',
  );
  await expect(exportButton(page)).toBeFocused();
});

test('a closing dialog leaves focus in an independent dialog focused since', async ({ page }) => {
  await renameButton(page).focus();
  await page.keyboard.press('Enter');
  await expectFocus(page, 'input:reports');
  const handled = await closeHandled(rename(page));
  await page.evaluate(() => {
    const dialogs = [...document.querySelectorAll('dialog')];
    const titled = (title: string) =>
      dialogs.find((dialog) => dialog.querySelector('h2')?.textContent === title)!;
    const other = titled('Delete file');
    // Non-modal, so the page stays focusable and a wrong restore would show.
    other.show();
    titled('Rename folder').close();
    (other.querySelector('.hielo-dialog__header button') as HTMLElement).focus();
  });
  await handled();
  expect(
    await page.evaluate(
      () => document.activeElement?.closest('dialog')?.querySelector('h2')?.textContent,
    ),
    'a closing dialog took focus from an independent dialog',
  ).toBe('Delete file');
});

const trigger = (page: Page) => page.getByRole('button', { name: 'Reading state' });
const panel = (page: Page) => page.getByRole('dialog', { name: 'Reading state' });
const popoverOpen = (page: Page) => page.getByTestId('popover-open');

// Opens the popover and waits until its toggle event has been handled: bound open is true
// and focus is on the dismiss button.
async function openPopover(page: Page, how: 'click' | 'Enter') {
  if (how === 'click') {
    await trigger(page).click();
  } else {
    await trigger(page).focus();
    await page.keyboard.press('Enter');
  }
  await expect(popoverOpen(page)).toHaveText('true');
  await expectFocus(page, 'button:Close');
}

test('a wrapping Popover trigger keeps its name and open panel anchored', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  const demo = page.getByTestId('wrapping-popover');
  const label = 'Thaw deep-frozen samples before analysis.';
  const button = demo.getByRole('button', { name: label, exact: true });
  await button.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await button.press('Enter');
  const dialog = demo.getByRole('dialog', { name: 'Reading state', exact: true });
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => button.evaluate((node) => (node as HTMLButtonElement).popoverTargetElement?.id))
    .toBe(await dialog.getAttribute('id'));
  const before = await button.boundingBox();
  await demo.evaluate((node) => {
    node.style.inlineSize = '8rem';
  });
  await expect
    .poll(async () => {
      const [anchor, host, popup] = await Promise.all([
        button.boundingBox(),
        demo.boundingBox(),
        dialog.boundingBox(),
      ]);
      return Boolean(
        before &&
        anchor &&
        host &&
        popup &&
        anchor.height > before.height &&
        anchor.width <= host.width + 1 &&
        popup.y >= anchor.y + anchor.height &&
        popup.y - anchor.y - anchor.height < 12 &&
        popup.y + popup.height <= 900,
      );
    })
    .toBe(true);
  await expect(button).toHaveAccessibleName(label);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});

test('top-layer Popover keeps clipboard success with the keyboard copy control', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Reads back the browser clipboard in Chromium.');
  await page.setViewportSize({ width: 1200, height: 900 });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('previous clipboard contents'));

  const host = page.getByTestId('wrapping-popover');
  const opener = host.getByRole('button', { name: 'Thaw deep-frozen samples before analysis.' });
  await opener.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await opener.press('Enter');

  const popup = host.getByRole('dialog', { name: 'Reading state' });
  await expect(popup.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
  const copy = popup.getByRole('button', { name: 'Copy', exact: true });
  await pressTab(page);
  await expect(copy).toBeFocused();
  await page.keyboard.press('Space');

  const confirmation = copy.locator('xpath=..').getByText('Copied', { exact: true });
  await expect(confirmation).toBeInViewport();
  await expect(copy).toBeFocused();
  await expect(popup.getByRole('textbox', { name: 'Text to copy' })).toHaveCount(0);
  await expect(popup.locator('[aria-live="polite"]')).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('north-ridge.csv');

  await page.keyboard.press('Escape');
  await expect(popup).toBeHidden();
  await expect(opener).toBeFocused();
});

test('top-layer Popover clears clipping and keeps clipboard fallback reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')),
      },
    });
  });

  const host = page.getByTestId('wrapping-popover');
  const opener = host.getByRole('button', { name: 'Thaw deep-frozen samples before analysis.' });
  await opener.evaluate((node) => node.scrollIntoView({ block: 'center' }));
  await opener.press('Enter');
  await expect(opener).toHaveAttribute('aria-expanded', 'true');

  // A bounding box alone can extend into a clipped or covered area. Find a point
  // beyond the host, inside both the higher-stacked sibling and the open panel.
  const popup = host.getByRole('dialog', { name: 'Reading state' });
  await expect
    .poll(() =>
      popup.evaluate((node) => {
        const host = node.closest('[data-testid="wrapping-popover"]')!;
        const sibling = host.nextElementSibling!;
        const a = node.getBoundingClientRect();
        const b = sibling.getBoundingClientRect();
        const left = Math.max(a.left, b.left, 0);
        const right = Math.min(a.right, b.right, window.innerWidth);
        const top = Math.max(a.top, b.top, host.getBoundingClientRect().bottom, 0);
        const bottom = Math.min(a.bottom, b.bottom, window.innerHeight);
        if (right <= left || bottom <= top || !node.matches(':popover-open')) return false;

        const hits = document.elementsFromPoint((left + right) / 2, (top + bottom) / 2);
        return node.contains(hits[0] ?? null) && hits.includes(sibling);
      }),
    )
    .toBe(true);

  const copy = popup.getByRole('button', { name: 'Copy', exact: true });
  await copy.press('Enter');
  const field = popup.getByRole('textbox', { name: 'Text to copy' });
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('north-ridge.csv');
  await expect
    .poll(() =>
      field.evaluate((node: HTMLTextAreaElement) => [node.selectionStart, node.selectionEnd]),
    )
    .toEqual([0, 'north-ridge.csv'.length]);
  await expect(popup.locator('[aria-live="polite"]')).toContainText("Couldn't copy");
  await field.click({ trial: true });

  await page.keyboard.press('Escape');
  await expect(popup).toBeHidden();
  await expect(opener).toBeFocused();
});

test('Enter opens the popover with focus inside; Escape returns focus', async ({ page }) => {
  await openPopover(page, 'Enter');
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(popoverOpen(page)).toHaveText('false');
  await expectFocus(page, 'button:Reading state');
});

test('Enter on a trigger scrolled out of view since it took focus brings it back, the panel beside it', async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 300 });
  await trigger(page).focus();
  const outOfView = () =>
    trigger(page).evaluate((button) => {
      const box = button.getBoundingClientRect();
      return box.bottom <= 0 || box.top >= window.innerHeight;
    });
  // WebKit reveals a focused element at its next rendering update; wait for that first.
  await expect.poll(outOfView).toBe(false);
  await trigger(page).evaluate((button) =>
    window.scrollBy(0, button.getBoundingClientRect().bottom + 300),
  );
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  expect(await outOfView(), 'the trigger is still in view').toBe(true);
  await page.keyboard.press('Enter');
  await expect(popoverOpen(page)).toHaveText('true');
  expect(await outOfView(), 'the trigger stayed out of view').toBe(false);
  const inView = await panel(page).evaluate((element) => {
    const box = element.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= window.innerHeight;
  });
  expect(inView, 'the panel opened out of view').toBe(true);
});

test('the dismiss button returns focus to the trigger', async ({ page }) => {
  await openPopover(page, 'click');
  await panel(page).getByRole('button', { name: 'Close' }).click();
  await expect(panel(page)).toBeHidden();
  await expect(popoverOpen(page)).toHaveText('false');
  await expectFocus(page, 'button:Reading state');
});

test('Escape before the opening toggle event arrives still closes the popover', async ({
  page,
}) => {
  // The panel opens natively on the click; its toggle event comes in a later task, which a
  // loaded browser can delay past the next key press. Resolves once that event is handled.
  const id = await trigger(page).evaluate(async (button: HTMLButtonElement) => {
    const opened = document.getElementById(button.getAttribute('popovertarget')!)!;
    const toggled = new Promise((resolve) =>
      opened.addEventListener('toggle', () => setTimeout(resolve, 0), { once: true }),
    );
    button.click();
    opened.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await toggled;
    return opened.id;
  });
  expect(
    await page.evaluate((id) => document.getElementById(id)!.matches(':popover-open'), id),
    'Escape left the panel open once its toggle event arrived',
  ).toBe(false);
  await expect(popoverOpen(page)).toHaveText('false');
  await expectFocus(page, 'button:Reading state');
});

test('a click on another control closes the popover and keeps focus there', async ({ page }) => {
  await openPopover(page, 'click');
  await page.getByRole('button', { name: 'Next to the popover' }).click();
  await expect(panel(page)).toBeHidden();
  // The state follows the native toggle event; once it has, focus must still be where the
  // click put it: on the clicked button, or on the page where a click does not focus a button
  // (Safari on macOS). Either way the popover did not take focus back to its trigger.
  await expect(popoverOpen(page)).toHaveText('false');
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
  if (clickFocusesButtons(page)) {
    expect(await focused(page)).toBe('button:Next to the popover');
  } else {
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  }
});

test('opening a menu closes the popover, and its state follows', async ({ page }) => {
  await openPopover(page, 'click');
  await page.getByRole('button', { name: 'Actions', exact: true }).click();
  await expect(panel(page)).toBeHidden();
  await expect(popoverOpen(page)).toHaveText('false');
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
});

test('the consumer closing the popover through its binding hides the panel', async ({ page }) => {
  await openPopover(page, 'click');
  await panel(page).getByRole('button', { name: 'Got it' }).click();
  await expect(panel(page)).toBeHidden();
  await expect(popoverOpen(page)).toHaveText('false');
  await expect(trigger(page)).toHaveAttribute('aria-expanded', 'false');
});

test('a popover without the dismiss button remains named and closes by Escape or outside click', async ({
  page,
}) => {
  const opener = page.getByRole('button', { name: 'Reading note', exact: true });
  const note = page.getByRole('dialog', { name: 'Reading note', exact: true });
  await opener.focus();
  await page.keyboard.press('Enter');
  await expect(opener).toHaveAttribute('aria-expanded', 'true');
  await expect(note).toBeFocused();
  await expect(note.getByRole('button', { name: 'Close' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(note).toBeHidden();
  await expect(opener).toBeFocused();

  await opener.click();
  await expect(note).toBeFocused();
  const outside = page.getByRole('button', { name: 'Next to the popover' });
  await outside.click();
  await expect(note).toBeHidden();
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  if (clickFocusesButtons(page)) {
    await expect(outside).toBeFocused();
  } else {
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  }
});
