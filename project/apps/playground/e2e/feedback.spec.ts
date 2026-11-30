import { expect, test, type Page } from '@playwright/test';

import { openPrimitives, pressTab, recordAnnouncements } from './fixtures';

// Flashbar, CopyToClipboard and ErrorBoundary in a real browser: announcements, focus after
// dismissal, the clipboard and its fallback, and a contained failure. The examples are in the
// feedback section of the primitives page.

const section = (page: Page) => page.locator('#example-feedback');
const flashbar = (page: Page) => section(page).getByRole('region', { name: 'Notifications' });
const notification = (page: Page, header: string) =>
  flashbar(page).getByRole('listitem').filter({ hasText: header });
const record = (page: Page, politeness: 'polite' | 'assertive') =>
  recordAnnouncements(page, `#example-feedback [aria-live="${politeness}"]`);
const occurrences = (said: string[], text: string) => said.join('\n').split(text).length - 1;

test('each arrival is announced once, at its severity, and nothing else is', async ({ page }) => {
  // The announcer keeps only the latest message per region within its delay, so arrivals in
  // one update or in quick succession could replace each other; only real regions show it.
  await openPrimitives(page);
  // The announcer never clears a region, so a startup announcement would still be there.
  await page.waitForTimeout(300);
  expect(
    (await section(page).locator('[aria-live]').allTextContents()).join('').trim(),
    'something was announced at startup',
  ).toBe('');
  const polite = await record(page, 'polite');
  const assertive = await record(page, 'assertive');
  await page.getByRole('button', { name: 'Raise two' }).click();
  await page.getByRole('button', { name: 'Raise success' }).click();
  await page.getByRole('button', { name: 'Raise error' }).click();
  await expect.poll(async () => (await polite()).join('\n')).toContain('Readings received 3');
  await expect
    .poll(assertive, { message: 'the error was not announced assertively' })
    .toEqual(['Error: Reading rejected 4. Access denied.']);
  await page.getByRole('button', { name: 'Reverse order' }).click();
  await page.waitForTimeout(300);
  const said = await polite();
  for (const text of [
    'Info: Sync started 1. Copying radar readings.',
    'Warning: Recorder nearly full 2. 92% used.',
    'Success: Readings received 3. All stations reported.',
  ]) {
    expect(occurrences(said, text), `“${text}” was not announced exactly once`).toBe(1);
  }
  expect(said.join('\n'), 'an item present at first render was announced').not.toContain(
    'Storm monitoring',
  );
  expect(said.join('\n'), 'the error was announced politely').not.toContain('Reading rejected');
  expect(await assertive(), 'a reorder or later arrival repeated the error').toHaveLength(1);
});

test('a steady stream of arrivals is announced while it continues', async ({ page }) => {
  // Restarting the announcer's delay on every arrival would hold every message back until the
  // stream stops; the fake clock keeps arrivals 40 ms apart for as long as the test needs.
  await page.clock.install();
  await openPrimitives(page);
  // Paused, page time moves only when the test runs it forward.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  const polite = await record(page, 'polite');
  const assertive = await record(page, 'assertive');
  for (let round = 0; round < 8; round += 1) {
    await page.getByRole('button', { name: 'Raise success' }).click();
    await page.clock.runFor(40);
    await page.getByRole('button', { name: 'Raise error' }).click();
    await page.clock.runFor(40);
  }
  // Still mid-stream: both regions have already spoken more than once.
  expect((await polite()).length, 'the polite region stayed silent').toBeGreaterThan(1);
  expect((await assertive()).length, 'the assertive region stayed silent').toBeGreaterThan(1);
  expect((await polite())[0]).toContain('Readings received 1');
  expect((await assertive())[0]).toContain('Reading rejected 2');
});

test('dismissing a notification moves focus to its neighbour, never the page', async ({ page }) => {
  await openPrimitives(page);
  await page.getByRole('button', { name: 'Raise success' }).click();
  await page.getByRole('button', { name: 'Raise success' }).click();
  // Readings received 2, Readings received 1, Storm monitoring is on.
  const dismiss = async (header: string) => {
    await notification(page, header).getByRole('button', { name: 'Dismiss' }).focus();
    await page.keyboard.press('Enter');
  };
  await dismiss('Readings received 1');
  await expect(
    notification(page, 'Storm monitoring'),
    'focus did not go to the next',
  ).toBeFocused();
  await dismiss('Storm monitoring');
  await expect(
    notification(page, 'Readings received 2'),
    'focus did not go to the previous one',
  ).toBeFocused();
  await dismiss('Readings received 2');
  await expect(flashbar(page), 'focus did not go to the flashbar').toBeFocused();

  // Removing an earlier notification in the same update still lands on the right neighbour.
  for (let n = 0; n < 4; n += 1) {
    await page.getByRole('button', { name: 'Raise success' }).click();
  }
  // Readings received 6, 5, 4, 3. One task dismisses 6 and then the focused 5, so both leave in
  // one update.
  await page.evaluate(() => {
    const dismissOf = (header: string) =>
      [...document.querySelectorAll('#example-feedback li')]
        .find((item) => item.textContent?.includes(header))!
        .querySelector<HTMLButtonElement>('button[aria-label="Dismiss"]')!;
    dismissOf('Readings received 5').focus();
    dismissOf('Readings received 6').click();
    dismissOf('Readings received 5').click();
  });
  await expect(notification(page, 'Readings received 6')).toHaveCount(0);
  await expect(
    notification(page, 'Readings received 4'),
    'a batch removal skipped a neighbour',
  ).toBeFocused();

  // A removal that did not take focus with it moves nothing.
  await page.evaluate(() =>
    document.addEventListener('click', () => (document.activeElement as HTMLElement).blur(), {
      capture: true,
      once: true,
    }),
  );
  await dismiss('Readings received 3');
  await expect(notification(page, 'Readings received 3')).toHaveCount(0);
  await page.waitForTimeout(100);
  expect(
    await page.evaluate(() => document.activeElement === document.body),
    'focus was moved although the removal did not displace it',
  ).toBe(true);

  // An application that moves focus itself while dismissing keeps it there.
  for (let n = 0; n < 2; n += 1) {
    await page.getByRole('button', { name: 'Raise success' }).click();
  }
  // Readings received 8, 7, 4.
  await page.evaluate(() =>
    document.addEventListener(
      'click',
      () =>
        [...document.querySelectorAll('button')]
          .find((button) => button.textContent?.trim() === 'Reverse order')!
          .focus(),
      { capture: true, once: true },
    ),
  );
  await dismiss('Readings received 7');
  await expect(notification(page, 'Readings received 7')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Reverse order' })).toBeFocused();

  // Nor does it override focus the application sets while the list updates.
  await page.evaluate(() => {
    const list = document.querySelector('#example-feedback ul')!;
    const observer = new MutationObserver(() => {
      observer.disconnect();
      [...document.querySelectorAll('button')]
        .find((button) => button.textContent?.trim() === 'Raise error')!
        .focus();
    });
    observer.observe(list, { childList: true });
  });
  await dismiss('Readings received 8');
  await expect(notification(page, 'Readings received 8')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Raise error' }),
    'focus set by the application was overridden',
  ).toBeFocused();
});

test('the storm notice stack gives back room for freezing controls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await openPrimitives(page);
  const advance = page.getByRole('button', { name: 'Advance', exact: true });
  const restart = page.getByRole('button', { name: 'Restart', exact: true });
  const viewFromFeedback = () => section(page).evaluate((node) => node.scrollIntoView(true));
  const expectVisibleNotices = async (headers: string[]) => {
    const visible = flashbar(page).getByRole('listitem');
    await expect(visible).toHaveCount(headers.length);
    await expect(visible).toContainText(headers);
  };
  const welcome = 'Storm monitoring is on';

  await viewFromFeedback();
  await expect(advance).toBeInViewport({ ratio: 1 });
  await expect(restart).toBeInViewport({ ratio: 1 });

  await page.getByRole('button', { name: 'Raise error' }).click();
  await page.getByRole('button', { name: 'Raise success' }).click();
  const raiseTwo = page.getByRole('button', { name: 'Raise two' });
  await raiseTwo.click();
  await raiseTwo.click();
  await expectVisibleNotices([
    'Sync started 5',
    'Recorder nearly full 6',
    'Sync started 3',
    'Recorder nearly full 4',
    'Readings received 2',
    'Reading rejected 1',
    welcome,
  ]);
  const oldError = notification(page, 'Reading rejected 1');
  const details = oldError.locator('summary');
  await details.focus();
  await page.keyboard.press('Enter');
  await expect(oldError.locator('details')).toHaveAttribute('open', '');

  await viewFromFeedback();
  const bounds = await advance.boundingBox();
  expect(bounds?.y, 'mixed notice stack pushes Advance below the viewport').toBeGreaterThanOrEqual(
    640,
  );
  await expect(restart).not.toBeInViewport();

  const fewer = flashbar(page).getByRole('button', { name: 'Show fewer' });
  const more = (count: number) =>
    flashbar(page).getByRole('button', { name: `Show ${count} more` });
  await expect(
    fewer,
    'the accumulated storm notices need a user-controlled disclosure',
  ).toBeVisible();
  await expect(fewer).toHaveAttribute('aria-expanded', 'true');
  await fewer.focus();
  await page.keyboard.press('Enter');
  await expect(more(6)).toBeFocused();
  await expect(more(6)).toHaveAttribute('aria-expanded', 'false');
  await expectVisibleNotices(['Sync started 5']);
  await viewFromFeedback();
  await expect(advance).toBeInViewport({ ratio: 1 });
  await expect(restart).toBeInViewport({ ratio: 1 });

  const dismissSync = notification(page, 'Sync started 5').getByRole('button', { name: 'Dismiss' });
  await more(6).focus();
  await pressTab(page);
  await expect(dismissSync).toBeFocused();
  await pressTab(page);
  await expect(
    page.getByRole('button', { name: 'Turn on' }),
    'Tab skipped hidden notice controls',
  ).toBeFocused();
  await dismissSync.focus();
  await page.keyboard.press('Enter');
  const quota = notification(page, 'Recorder nearly full 6');
  await expect(quota).toBeFocused();
  await expectVisibleNotices(['Recorder nearly full 6']);

  // Let the original announcements finish before observing the new batch.
  await expect(
    section(page)
      .locator('[aria-live="assertive"]')
      .filter({ hasText: 'Error: Reading rejected 1. Access denied.' }),
  ).toHaveCount(1);
  await expect(
    section(page).locator('[aria-live="polite"]').filter({ hasText: 'Recorder nearly full 6' }),
  ).toHaveCount(1);
  const polite = await record(page, 'polite');
  const assertive = await record(page, 'assertive');
  // Invoke the real demo's two controls in one task. The new error is hidden from its first render,
  // and the previously focused quota notice also moves out of sight.
  await page.evaluate(() => {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('#example-feedback button')];
    buttons.find((button) => button.textContent?.trim() === 'Raise error')!.click();
    buttons.find((button) => button.textContent?.trim() === 'Raise two')!.click();
  });
  await expectVisibleNotices(['Sync started 8']);
  await expect(notification(page, 'Sync started 8')).toBeFocused();
  await expect.poll(assertive).toEqual(['Error: Reading rejected 7. Access denied.']);
  const warning = 'Warning: Recorder nearly full 9. 92% used.';
  await expect.poll(async () => (await polite()).join('\n')).toContain(warning);
  const newPolite = await polite();
  expect(newPolite).toHaveLength(1);
  expect(occurrences(newPolite, 'Info: Sync started 8. Copying radar readings.')).toBe(1);
  expect(occurrences(newPolite, warning)).toBe(1);

  await more(8).focus();
  await page.keyboard.press('Enter');
  await expect(fewer).toBeFocused();
  await expectVisibleNotices([
    'Sync started 8',
    'Recorder nearly full 9',
    'Reading rejected 7',
    'Recorder nearly full 6',
    'Sync started 3',
    'Recorder nearly full 4',
    'Readings received 2',
    'Reading rejected 1',
    welcome,
  ]);
  await expect(oldError.locator('details')).toHaveAttribute('open', '');
  await oldError.getByRole('button', { name: 'Retry' }).focus();
  await page.keyboard.press('Enter');
  await expect(notification(page, welcome)).toBeFocused();
  await expect(oldError).toHaveCount(0);
  // Drain the announcement queue after revealing and retrying to catch delayed duplicates.
  await page.waitForTimeout(350);
  expect(await polite()).toEqual(newPolite);
  expect(await assertive()).toEqual(['Error: Reading rejected 7. Access denied.']);
});

test('the owner controls Alert visibility and disables dismissal during sync', async ({ page }) => {
  await openPrimitives(page);
  const feedback = section(page);
  const show = feedback.getByRole('checkbox', { name: 'Show sync notice' });
  const busy = feedback.getByRole('checkbox', { name: 'Sync in progress' });
  const notice = feedback.locator('.hielo-alert').filter({ hasText: 'Radar readings sync' });
  const dismiss = notice.getByRole('button', { name: 'Dismiss' });
  const frost = feedback.locator('.hielo-alert').filter({ hasText: 'Frost alerts are off' });
  await expect(frost.getByRole('button', { name: 'Dismiss' })).toHaveCount(0);
  await expect(notice).toHaveCount(0);

  await show.press('Space');
  await expect(notice).toBeVisible();
  await expect(show).toBeFocused();

  await busy.press('Space');
  await expect(dismiss).toBeDisabled();
  await expect(busy).toBeFocused();
  await pressTab(page);
  await expect(dismiss).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await dismiss.click({ force: true });
  await expect(show).toBeChecked();
  await expect(notice).toBeVisible();

  await show.press('Space');
  await expect(notice).toHaveCount(0);
  await expect(show).toBeFocused();
  await show.press('Space');
  await expect(dismiss).toBeDisabled();
  await busy.press('Space');
  await expect(dismiss).toBeEnabled();

  await dismiss.focus();
  await page.keyboard.press('Enter');
  await expect(show).not.toBeChecked();
  await expect(notice).toHaveCount(0);
  await expect(show).toBeFocused();

  await show.press('Space');
  await busy.focus();
  await dismiss.evaluate((button) => (button as HTMLButtonElement).click());
  await expect(notice).toHaveCount(0);
  await expect(busy).toBeFocused();
});

// Replaces the clipboard before the page loads; engines differ in granting the real one.
async function clipboard(page: Page, mode: 'record' | 'reject' | 'absent' | 'hold') {
  await page.addInitScript((mode) => {
    const w = window as unknown as {
      copied: string[];
      resolveCopy?: () => void;
      rejectCopy?: () => void;
    };
    w.copied = [];
    const writeText = (text: string) => {
      w.copied.push(text);
      if (mode === 'reject') return Promise.reject(new DOMException('Denied', 'NotAllowedError'));
      if (mode === 'hold') {
        return new Promise<void>((resolve, reject) => {
          w.resolveCopy = resolve;
          w.rejectCopy = () => reject(new DOMException('Denied', 'NotAllowedError'));
        });
      }
      return Promise.resolve();
    };
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: mode === 'absent' ? undefined : { writeText },
    });
  }, mode);
  await openPrimitives(page);
}

const clipboardWrites = (page: Page) =>
  page.evaluate(() => (window as unknown as { copied: string[] }).copied);
const copyResults = (page: Page) => section(page).locator('[data-copy-results]');
const firstReadingId = 'wx:reading:north-ridge:2026-11-27';
const nextReadingId = 'wx:reading:north-ridge:changed';

async function holdReadingCopy(page: Page) {
  await clipboard(page, 'hold');
  const button = section(page).getByRole('button', { name: 'Copy reading ID' });
  const input = section(page).getByRole('textbox', { name: 'Value to copy' });
  await button.click();
  await expect(button, 'the copy button did not enter its pending state').toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await input.fill(nextReadingId);
  expect(await clipboardWrites(page)).toEqual([firstReadingId]);
  await expect(copyResults(page), 'copy results arrived before settlement').toHaveAttribute(
    'data-copy-results',
    '[]',
  );
  return { button, input };
}

test('copying confirms inline and through the announcer', async ({ page }) => {
  await clipboard(page, 'record');
  const polite = await record(page, 'polite');
  const feedback = page.locator('#example-feedback');
  const button = feedback.getByRole('button', { name: 'Copy reading ID', exact: true });
  await button.click();
  // The live region is rendered too (clipped to 1px), so look beside the button.
  const control = button.locator('xpath=..');
  await expect(
    control.getByText('Copied', { exact: true }),
    'no inline confirmation',
  ).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([
    'wx:reading:north-ridge:2026-11-27',
  ]);
  await expect.poll(polite, { message: 'the copy was not announced' }).toEqual(['Copied']);

  const value = 'frost-כפור-صقيع.csv';
  // The label changes with locale, but the same editor must survive each change.
  const editor = feedback.locator('#feedback-copy-value');
  const original = await editor.elementHandle();
  await editor.fill(value);
  const bytes = ['wx:reading:north-ridge:2026-11-27'];
  for (const [locale, confirmed] of [
    ['ar-SA', 'تم النسخ'],
    ['he-IL', 'הועתק'],
  ] as const) {
    await page.locator('[data-hielo-language]').selectOption(locale);
    await expect(feedback).toHaveCSS('direction', 'rtl');
    expect(await editor.evaluate((node, earlier) => node === earlier, original)).toBe(true);
    await expect(editor).toHaveValue(value);
    await feedback.locator('.hielo-copy').first().getByRole('button').click();
    bytes.push(value);
    await expect
      .poll(
        () => page.evaluate(() => (window as unknown as { copied: string[] }).copied),
        `copy must preserve mixed-direction bytes in ${locale}`,
      )
      .toEqual(bytes);
    await expect.poll(async () => (await polite()).at(-1)).toBe(confirmed);
  }
});

for (const mode of ['record', 'reject'] as const) {
  test(`an inline copy (${mode}) displays a label and copies the exact value`, async ({ page }) => {
    await clipboard(page, mode);
    const polite = await record(page, 'polite');
    const copy = page.getByRole('button', { name: 'Copy station ID' });
    const control = copy.locator('xpath=..');
    await expect(control.getByText('Station 1234', { exact: true })).toBeVisible();
    await copy.click();
    expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([
      'wx:station:1234',
    ]);

    if (mode === 'record') {
      await expect(control.getByText('Copied', { exact: true })).toBeVisible();
      await expect.poll(polite).toEqual(['Copied']);
    } else {
      const field = control.getByRole('textbox', { name: 'Text to copy' });
      await expect(field).toHaveValue('wx:station:1234');
      await expect(field).toHaveJSProperty('readOnly', true);
      await expect(field).toBeFocused();
      expect(
        await field.evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd]),
      ).toEqual([0, 'wx:station:1234'.length]);
      await expect.poll(polite).toEqual([expect.stringContaining("Couldn't copy")]);
    }
  });
}

test('a long inline checksum wraps and copies intact', async ({ page }, testInfo) => {
  const checksum = '9f2c7d41a8b0e3656a1df459c7820bfe3e569a70bd2f184c57e086b3a9c241df';
  await clipboard(page, 'record');
  const wrapper = section(page).getByTestId('copy-checksum');
  const copy = wrapper.getByRole('button', { name: 'Copy', exact: true });
  await expect(copy).toBeVisible();
  const geometry = await wrapper.evaluate(async (element) => {
    await document.fonts.ready;
    const preview = element.querySelector('.hielo-copy__value')!;
    const range = document.createRange();
    range.selectNodeContents(preview.firstChild!);
    const bounds = ({ left, right, top, width, height }: DOMRect) => ({
      left,
      right,
      top,
      width,
      height,
    });
    return {
      text: preview.textContent,
      wrapper: bounds(element.getBoundingClientRect()),
      button: bounds(element.querySelector('button')!.getBoundingClientRect()),
      fragments: Array.from(range.getClientRects(), bounds).filter(
        (rect) => rect.width > 0 && rect.height > 0,
      ),
    };
  });
  const tolerance = 0.5;
  const lines: number[] = [];
  for (const { top } of geometry.fragments) {
    if (!lines.some((line) => Math.abs(line - top) <= tolerance)) lines.push(top);
  }
  await testInfo.attach('checksum geometry', {
    body: JSON.stringify({ ...geometry, lineCount: lines.length }),
    contentType: 'application/json',
  });
  expect(geometry.text).toBe(checksum);
  expect(lines.length, 'Checksum text did not split across lines').toBeGreaterThan(1);
  for (const { left, right } of [...geometry.fragments, geometry.button]) {
    expect(left).toBeGreaterThanOrEqual(geometry.wrapper.left - tolerance);
    expect(right).toBeLessThanOrEqual(geometry.wrapper.right + tolerance);
  }

  await copy.click();
  expect(await clipboardWrites(page)).toEqual([checksum]);
});

test('disabled copies never write and a reason is shown when focused', async ({ page }) => {
  await clipboard(page, 'record');
  const native = page.getByRole('button', { name: 'Copy archive' });
  await expect(native).toHaveAttribute('disabled', '');
  await native.click({ force: true });

  for (const [name, reason] of [
    ['Copy draft', 'Publish the draft before copying'],
    ['Copy report ID', 'Request access to the report'],
  ] as const) {
    const button = page.getByRole('button', { name });
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toHaveAccessibleDescription(reason);
    await button.focus();
    await expect(button).toBeFocused();
    await expect(
      section(page).locator('.hielo-button__reason').filter({ hasText: reason }),
    ).toBeVisible();
    await button.press('Enter');
    await button.press('Space');
    await button.click({ force: true });
  }

  expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([]);
  await expect(section(page).getByRole('textbox', { name: 'Text to copy' })).toHaveCount(0);
  await expect(section(page).getByText('Copied', { exact: true })).toHaveCount(0);
});

for (const mode of ['reject', 'absent'] as const) {
  test(`without a usable clipboard (${mode}) the exact text is offered selected`, async ({
    page,
  }) => {
    // A single-line field would drop the line break, and no fallback would leave nothing to copy.
    await clipboard(page, mode);
    const polite = await record(page, 'polite');
    await page.getByRole('button', { name: 'Copy two lines' }).click();
    const field = section(page).getByRole('textbox', { name: 'Text to copy' });
    await expect(field).toBeFocused();
    await expect(field, 'the fallback changed the text').toHaveValue('line one\nline two');
    expect(
      await field.evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd]),
      'the text is not fully selected',
    ).toEqual([0, 'line one\nline two'.length]);
    await expect.poll(polite).toEqual([expect.stringContaining("Couldn't copy")]);
  });
}

test('a held clipboard write reports exactly the accepted reading ID', async ({ page }) => {
  const { button, input } = await holdReadingCopy(page);
  await page.evaluate(() => (window as unknown as { resolveCopy: () => void }).resolveCopy());
  await expect(button).not.toHaveAttribute('aria-busy', 'true');
  await expect(
    copyResults(page),
    'expected exactly one copied result with the attempted ID',
  ).toHaveAttribute(
    'data-copy-results',
    JSON.stringify([{ status: 'copied', text: firstReadingId }]),
  );
  await expect(copyResults(page)).toContainText(
    `Reading ID ${firstReadingId} is ready to paste into the report.`,
  );
  await expect(input).toHaveValue(nextReadingId);
  expect(await clipboardWrites(page)).toEqual([firstReadingId]);
});

test('a late clipboard failure keeps the attempted text and leaves focus alone', async ({
  page,
}) => {
  const { button, input } = await holdReadingCopy(page);
  await page.evaluate(() => (window as unknown as { rejectCopy: () => void }).rejectCopy());
  const field = section(page).getByRole('textbox', { name: 'Text to copy' });
  await expect(field, 'the fallback shows the current value, not the one attempted').toHaveValue(
    firstReadingId,
  );
  await expect(button).not.toHaveAttribute('aria-busy', 'true');
  await expect(
    copyResults(page),
    'expected exactly one failed result without a payload',
  ).toHaveAttribute('data-copy-results', JSON.stringify([{ status: 'failed' }]));
  await expect(input).toHaveValue(nextReadingId);
  expect(await clipboardWrites(page)).toEqual([firstReadingId]);
  await expect(input, 'the fallback took focus from where the user moved').toBeFocused();
  await expect(
    field,
    'the instruction does not fit a field that was not selected',
  ).toHaveAccessibleDescription(
    "Couldn't copy. Select and copy the text in the Text to copy field.",
  );
});

test('the consumer can move focus before a late clipboard fallback', async ({ page }) => {
  const { button } = await holdReadingCopy(page);
  await button.focus();
  await expect(button).toBeFocused();
  const focused = await page.evaluateHandle(() => {
    const targets: string[] = [];
    document.addEventListener('focusin', (event) => {
      if (event.target instanceof HTMLElement) targets.push(event.target.tagName);
    });
    return targets;
  });
  await page.evaluate(() => (window as unknown as { rejectCopy: () => void }).rejectCopy());
  const field = section(page).getByRole('textbox', { name: 'Text to copy' });
  await expect(field).toHaveValue(firstReadingId);
  await expect(button).not.toHaveAttribute('aria-busy', 'true');
  expect(await focused.jsonValue(), 'the fallback took focus during settlement').toEqual(['INPUT']);
  await expect(section(page).getByRole('textbox', { name: 'Reading ID in report' })).toBeFocused();
  await expect(copyResults(page)).toContainText('Enter the reading ID in the report manually.');
});

test('an exception from the consumer leaves a successful copy intact', async ({ page }) => {
  await clipboard(page, 'record');
  const sentinel = 'Report consumer could not focus its field';
  const errors: string[] = [];
  // WebKit includes the error name in an unhandled rejection's message.
  page.on('pageerror', (error) => errors.push(error.message.replace(/^Error: /, '')));
  await section(page)
    .getByRole('textbox', { name: 'Reading ID in report' })
    .evaluate((node, message) => {
      node.focus = () => {
        throw new Error(message);
      };
    }, sentinel);
  const button = section(page).getByRole('button', { name: 'Copy reading ID' });
  await button.focus();
  await button.press('Enter');
  await expect(button).not.toHaveAttribute('aria-busy', 'true');
  await expect(
    button.locator('xpath=..').getByText('Copied', { exact: true }),
    'a consumer exception replaced the success status',
  ).toBeVisible();
  await expect(copyResults(page)).toHaveAttribute(
    'data-copy-results',
    JSON.stringify([{ status: 'copied', text: firstReadingId }]),
  );
  await expect(section(page).getByRole('textbox', { name: 'Text to copy' })).toHaveCount(0);
  await expect
    .poll(() => errors, { message: 'the consumer exception did not surface' })
    .toEqual([sentinel]);
  expect(await clipboardWrites(page)).toEqual([firstReadingId]);
});

test('only the selected error boundary reports and retries the same chart failure', async ({
  page,
}) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await openPrimitives(page);
  const chart = page.getByTestId('usage-chart');
  const reports = page.getByTestId('chart-boundary-reports');
  const breakChart = page.getByRole('checkbox', { name: 'Break the temperature chart' });
  const reportFromGroup = page.getByRole('checkbox', {
    name: 'Report failures from the chart group',
  });
  const innerFallback = section(page).getByText("This part of the page couldn't be shown.");
  const outerFallback = page.getByTestId('chart-group-fallback');
  const firstReport = 'chart/temperature-chart/true';
  const bothReports = firstReport + ', group/chart-group/true';

  await expect(chart).toHaveText('Temperature chart: −4 °C');
  await expect(reports).toHaveCount(0);
  await breakChart.check();
  await expect(chart).toHaveCount(0);
  await expect(innerFallback).toBeVisible();
  await expect(outerFallback).toHaveCount(0);
  await expect(reports).toHaveText(firstReport);

  await page.getByRole('button', { name: 'Advance' }).click();
  await expect(
    section(page).getByRole('progressbar', { name: 'Freezing samples' }),
  ).toHaveAttribute('aria-valuenow', '55');
  await breakChart.uncheck();
  await section(page).getByRole('button', { name: 'Retry' }).click();
  await expect(chart).toHaveText('Temperature chart: −4 °C');
  await expect(reports).toHaveText(firstReport);

  await reportFromGroup.check();
  await breakChart.check();
  const groupRetry = outerFallback.getByRole('button', { name: 'Retry' });
  await expect(groupRetry).toBeVisible();
  await expect(chart).toHaveCount(0);
  await expect(innerFallback).toHaveCount(0);
  await expect(reports).toHaveText(bothReports);

  await breakChart.uncheck();
  await reportFromGroup.focus();
  await pressTab(page);
  await expect(groupRetry).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(chart).toHaveText('Temperature chart: −4 °C');
  await expect(outerFallback).toHaveCount(0);
  await expect(reports).toHaveText(bothReports);
  expect(errors).toEqual([]);
});
