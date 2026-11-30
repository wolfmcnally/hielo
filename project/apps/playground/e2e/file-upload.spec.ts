import { createHash } from 'node:crypto';

import { expect, test, type Page } from '@playwright/test';
import { chooseAppearance, pressTab } from './fixtures';

// File intake in a browser: the picker by keyboard, files dropped, each limit shown on its own
// file and announced, and a native form that submits exactly the listed files, refuses to while
// one breaks a limit, and empties on reset.

const section = (page: Page) => page.locator('#example-files');

function upload(page: Page) {
  const scope = section(page);
  return {
    picker: scope.getByLabel('Attachments'),
    signature: scope.getByLabel('Signature', { exact: true }),
    dropzone: scope.locator('.hielo-file-dropzone'),
    region: scope.locator('.hielo-file-upload .hielo-field-message'),
    tokens: scope.getByRole('list', { name: 'Files' }).getByRole('listitem'),
    remove: (name: string) => scope.getByRole('button', { name: `Remove ${name}` }),
    send: scope.getByRole('button', { name: 'Send' }),
    reset: scope.getByRole('button', { name: 'Reset' }),
    listed: scope.getByTestId('file-listed'),
    submitted: scope.getByTestId('file-submitted'),
  };
}

const text = (name: string, size = 10) => ({
  name,
  mimeType: 'text/plain',
  buffer: Buffer.alloc(size),
});

/** Drags files made in the page onto the dropzone; returns whether dragover and drop were cancelled. */
function drop(page: Page, names: string[]) {
  return section(page)
    .locator('.hielo-file-dropzone')
    .evaluate(async (zone, names) => {
      const transfer = new DataTransfer();
      const type = (name: string) => (name.endsWith('.pdf') ? 'application/pdf' : 'text/plain');
      const files = names.map((name) => new File(['x'], name, { type: type(name) }));
      for (const file of files) {
        transfer.items.add(file);
      }
      const dropped = ((window as unknown as { hieloDropped?: File[] }).hieloDropped ??= []);
      dropped.push(...files);
      const fire = (type: string) =>
        zone.dispatchEvent(
          new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: transfer }),
        );
      fire('dragenter');
      const over = !fire('dragover');
      await new Promise(requestAnimationFrame);
      const active = zone.hasAttribute('data-active');
      const dropped_ = !fire('drop');
      await new Promise(requestAnimationFrame);
      return { over, active, drop: dropped_, after: zone.hasAttribute('data-active') };
    }, names);
}

/** What the form would submit for the upload: its files, by name, and whether each was dropped. */
function formFiles(page: Page) {
  return section(page)
    .locator('form')
    .evaluate((form: HTMLFormElement) => {
      const dropped = (window as unknown as { hieloDropped?: File[] }).hieloDropped ?? [];
      return new FormData(form)
        .getAll('attachments')
        .map(
          (file) => `${(file as File).name}${dropped.includes(file as File) ? ' (dropped)' : ''}`,
        );
    });
}

const validity = (page: Page) =>
  upload(page).picker.evaluate((input: HTMLInputElement) => ({
    customError: input.validity.customError,
    valueMissing: input.validity.valueMissing,
  }));

async function thumbnailUrls(page: Page) {
  const active = await page.evaluateHandle(() => {
    const create = URL.createObjectURL;
    const revoke = URL.revokeObjectURL;
    const live = new Map<string, string>();
    URL.createObjectURL = (file) => {
      const url = create(file);
      live.set(url, (file as File).name);
      return url;
    };
    URL.revokeObjectURL = (url) => {
      live.delete(url);
      revoke(url);
    };
    return live;
  });
  const liveNames = () => active.evaluate((urls) => [...urls.values()].sort());
  return { active, liveNames };
}

const image = (name: string) => ({
  name,
  mimeType: 'image/gif',
  buffer: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
});

test.beforeEach(async ({ page }) => {
  await page.goto('/#/primitives/files');
});

test('the picker is reached by keyboard and opens the platform chooser', async ({ page }) => {
  const form = upload(page);
  await form.signature.focus();
  await pressTab(page, { shift: true });
  await expect(form.picker).toBeFocused();
  const chooser = page.waitForEvent('filechooser');
  await page.keyboard.press('Space');
  await (await chooser).setFiles([text('notes.txt')]);
  await expect(form.tokens).toHaveCount(1);
  await expect(form.listed).toHaveText('notes.txt');
});

test('files dropped on the dropzone are added, and only file drags are taken', async ({ page }) => {
  const form = upload(page);
  await form.picker.setInputFiles([text('a.txt')]);
  expect(await drop(page, ['b.txt', 'bad.pdf'])).toEqual({
    over: true,
    active: true,
    drop: true,
    after: false,
  });
  await expect(form.listed).toHaveText('a.txt, b.txt, bad.pdf');
  // A drop bypasses the picker's filter; the type is checked all the same.
  await expect(form.tokens.nth(2)).toContainText('Not an accepted type (.txt,image/*)');
  // A drag of text is not a drop of files: left to the page, and the area stays inactive.
  const plain = await form.dropzone.evaluate((zone) => {
    const transfer = new DataTransfer();
    transfer.setData('text/plain', 'hello');
    return zone.dispatchEvent(
      new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: transfer }),
    );
  });
  expect(plain).toBe(true);
  await expect(form.dropzone).not.toHaveAttribute('data-active');
});

test('each file shows the limit it breaks, and the form submits only once they are removed', async ({
  page,
}) => {
  const form = upload(page);
  await expect(form.region).toHaveAttribute('aria-live', 'polite');
  await expect(form.region).toHaveText('');
  await form.picker.setInputFiles([
    text('a.txt'),
    { name: 'big.png', mimeType: 'image/png', buffer: Buffer.alloc(1_500_000) },
    { name: 'c.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10) },
  ]);
  await expect(form.tokens.nth(1)).toContainText('Larger than 1 MB by 500 kB');
  await expect(form.tokens.nth(2)).toContainText('Not an accepted type (.txt,image/*)');
  await expect(form.tokens.nth(0)).not.toContainText('Error');
  await expect(form.remove('big.png')).toHaveAccessibleDescription(/Larger than 1 MB/);
  await expect(form.region).toHaveText('Remove the files that are over the limits');
  await expect(form.picker).toHaveAttribute('aria-invalid', 'true');
  await expect(form.picker).toHaveAccessibleDescription(
    /Remove the files that are over the limits/,
  );

  // The browser refuses the submission while a file breaks a limit.
  await form.send.click();
  expect(await validity(page)).toEqual({ customError: true, valueMissing: false });
  await expect(form.submitted).toHaveText('');

  // A picker dismissed empty leaves the list, and what the form would send, as they were.
  await form.picker.setInputFiles([]);
  await expect(form.tokens).toHaveCount(3);
  expect(await formFiles(page)).toEqual(['a.txt', 'big.png', 'c.pdf']);

  // Removed by keyboard, the errors leave with their files.
  await form.remove('big.png').focus();
  await page.keyboard.press('Enter');
  await form.remove('c.pdf').press('Enter');
  await expect(form.tokens).toHaveCount(1);
  await expect(form.region).toHaveText('');
  await expect(form.picker).not.toHaveAttribute('aria-invalid');

  // Dropped files join the chosen one; a fourth is over the count.
  await drop(page, ['d.txt', 'e.txt', 'f.txt']);
  await expect(form.tokens.nth(3)).toContainText('More than 3 files');
  await expect(form.region).toHaveText('Remove the files that are over the limits');
  await form.remove('f.txt').press('Enter');

  expect(await formFiles(page)).toEqual(['a.txt', 'd.txt (dropped)', 'e.txt (dropped)']);
  await form.send.click();
  await expect(form.submitted).toHaveText(
    'attachments=a.txt&attachments=d.txt&attachments=e.txt&signature=',
  );

  // One removed and another chosen, the form sends the new list.
  await form.remove('e.txt').press('Enter');
  await form.picker.setInputFiles([text('g.txt')]);
  await form.send.click();
  await expect(form.submitted).toHaveText(
    'attachments=a.txt&attachments=d.txt&attachments=g.txt&signature=',
  );
});

test('file warnings follow the file and preserve native submission after errors are removed', async ({
  page,
}) => {
  const form = upload(page);
  await form.picker.setInputFiles([
    { name: 'near.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(950_000) },
    text('near.txt', 950_000),
    text('normal.txt'),
  ]);
  await expect(form.remove('near.pdf')).toHaveAccessibleDescription(/Not an accepted type/);
  await expect(form.remove('near.pdf')).not.toHaveAccessibleDescription(
    /Approaching the 1 MB limit/,
  );
  await expect(form.remove('near.txt')).toHaveAccessibleDescription(
    /Warning Approaching the 1 MB limit/,
  );
  await expect(form.remove('normal.txt')).not.toHaveAccessibleDescription(
    /Approaching the 1 MB limit/,
  );
  await expect(form.picker).toHaveAttribute('aria-invalid', 'true');
  await form.send.click();
  await expect(form.submitted).toBeEmpty();

  await form.remove('near.pdf').press('Enter');
  await expect(form.remove('near.txt')).toBeFocused();
  await expect(form.remove('near.txt')).toHaveAccessibleDescription(/Approaching the 1 MB limit/);
  await expect(form.picker).not.toHaveAttribute('aria-invalid', 'true');
  expect(await validity(page)).toEqual({ customError: false, valueMissing: false });
  expect(await formFiles(page)).toEqual(['near.txt', 'normal.txt']);
  await form.send.click();
  await expect(form.submitted).toContainText('attachments=near.txt&attachments=normal.txt');
});

test('authored errors stay with their files while the application refuses drafts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const form = upload(page);
  const formError = section(page).locator('form > [aria-live="polite"]');
  const token = (name: string) =>
    form.tokens.filter({ has: page.getByRole('button', { name: `Remove ${name}`, exact: true }) });
  const draftMessage = 'Replace this draft with the final file.';
  const warning = 'Approaching the 1 MB limit';
  const final = { ...text('final.txt'), buffer: Buffer.from('final\0\xff', 'latin1') };
  const draft = { ...text('budget.draft.txt'), buffer: Buffer.alloc(950_000, 0xa7) };
  const attachments = () =>
    section(page)
      .locator('form')
      .evaluate((form: HTMLFormElement) =>
        Promise.all(
          (new FormData(form).getAll('attachments') as File[]).map(async (file) => ({
            name: file.name,
            type: file.type,
            bytes: Array.from(
              new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer())),
              (byte) => byte.toString(16).padStart(2, '0'),
            ).join(''),
          })),
        ),
      );
  const original = [final, draft].map(({ name, mimeType, buffer }) => ({
    name,
    type: mimeType,
    bytes: createHash('sha256').update(buffer).digest('hex'),
  }));

  await form.picker.setInputFiles([final, draft]);
  await expect(token(draft.name)).toContainText(warning);
  await expect(formError).toBeEmpty();
  expect(await attachments()).toEqual(original);

  await form.send.click();
  await expect(formError).toHaveText('Review the highlighted attachments.');
  await expect(token(draft.name).getByText(draftMessage)).toBeVisible();
  await expect(token(final.name)).not.toContainText(draftMessage);
  await expect(token(draft.name)).not.toContainText(warning);
  await expect(form.remove(draft.name)).toHaveAccessibleDescription(/Error Replace this draft/);
  await expect(form.submitted).toBeEmpty();
  expect(await validity(page)).toEqual({ customError: false, valueMissing: false });
  await expect(form.picker).not.toHaveAttribute('aria-invalid');
  await expect(form.region).toBeEmpty();
  expect(await attachments()).toEqual(original);

  const finalBounds = (await token(final.name).boundingBox())!;
  const draftBounds = (await token(draft.name).boundingBox())!;
  expect(
    draftBounds.y - (finalBounds.y + finalBounds.height),
    `the rejected draft token should start below the final token (bounds: ${JSON.stringify({
      final: finalBounds,
      draft: draftBounds,
    })})`,
  ).toBeGreaterThanOrEqual(-1);
  expect(Math.abs(draftBounds.x - finalBounds.x)).toBeLessThanOrEqual(1);

  const oversized = 'oversized.draft.txt';
  await form.picker.setInputFiles(text(oversized, 1_000_001));
  await expect(token(oversized)).toContainText('Larger than 1 MB by 1 byte');
  await expect(token(oversized)).not.toContainText(draftMessage);
  await expect(form.region).toHaveText('Remove the files that are over the limits');
  expect(await validity(page)).toEqual({ customError: true, valueMissing: false });

  await form.remove(final.name).press('Enter');
  await expect(form.remove(draft.name)).toBeFocused();
  await expect(token(draft.name).getByText(draftMessage)).toBeVisible();
  await form.remove(draft.name).press('Enter');
  await form.remove(oversized).press('Enter');
  await expect(form.picker).toBeFocused();
  await expect(formError).toBeEmpty();

  await form.picker.setInputFiles(final);
  await form.send.click();
  await expect(form.submitted).toHaveText('attachments=final.txt&signature=');
  expect(await attachments()).toEqual([original[0]]);

  await form.picker.setInputFiles(draft);
  await form.send.click();
  await expect(formError).toHaveText('Review the highlighted attachments.');
  await expect(form.submitted).toBeEmpty();
  await form.reset.click();
  await expect(formError).toBeEmpty();
  await expect(form.tokens).toHaveCount(0);
  expect(await validity(page)).toEqual({ customError: false, valueMissing: true });
  await form.picker.setInputFiles(draft);
  await expect(token(draft.name)).toContainText(warning);
  await expect(formError).toBeEmpty();
});

test('a group warning describes the native input, yields to limit errors and allows submission', async ({
  page,
}) => {
  const form = upload(page);
  const groupWarning = 'Check attachments for sensitive information.';
  await section(page).getByRole('checkbox', { name: 'Show upload warning' }).check();
  await expect(form.region).toHaveAttribute('aria-live', 'polite');
  await expect(form.region).toContainText(groupWarning);
  await expect(form.picker).toHaveAccessibleDescription(
    /Check attachments for sensitive information/,
  );
  await expect(form.picker).not.toHaveAttribute('aria-invalid', 'true');

  await form.picker.setInputFiles([
    { name: 'wrong.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(4) },
    text('near.txt', 950_000),
  ]);
  await expect(form.region).toHaveText('Remove the files that are over the limits');
  await expect(form.picker).not.toHaveAccessibleDescription(
    /Check attachments for sensitive information/,
  );
  await expect(form.picker).toHaveAttribute('aria-invalid', 'true');
  await expect(form.remove('near.txt')).toHaveAccessibleDescription(/Approaching the 1 MB limit/);
  await form.send.click();
  await expect(form.submitted).toBeEmpty();

  await form.remove('wrong.pdf').press('Enter');
  await expect(form.remove('near.txt')).toBeFocused();
  await expect(form.region).toContainText(groupWarning);
  await expect(form.picker).toHaveAccessibleDescription(
    /Check attachments for sensitive information/,
  );
  await expect(form.picker).not.toHaveAttribute('aria-invalid', 'true');
  expect(await validity(page)).toEqual({ customError: false, valueMissing: false });
  expect(await formFiles(page)).toEqual(['near.txt']);
  await form.send.click();
  await expect(form.submitted).toContainText('attachments=near.txt');
});

test('a reset empties the list and the input, clearing an over-limit error', async ({ page }) => {
  const form = upload(page);
  await form.picker.setInputFiles([
    { name: 'c.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10) },
  ]);
  await expect(form.region).not.toHaveText('');
  await form.reset.click();
  await expect(form.tokens).toHaveCount(0);
  await expect(form.listed).toHaveText('');
  await expect(form.region).toHaveText('');
  // An empty picker still sends its name, with an empty file, as HTML specifies.
  expect(await formFiles(page)).toEqual(['']);
  // Required again, as when the page opened.
  expect(await validity(page)).toEqual({ customError: false, valueMissing: true });
});

test('a standalone file input shows what it holds, submits it and clears on reset', async ({
  page,
}) => {
  const form = upload(page);
  const chosen = section(page).locator('.hielo-file-input__chosen');
  await form.picker.setInputFiles([text('a.txt')]);
  await form.signature.setInputFiles([
    { name: 'sig.png', mimeType: 'image/png', buffer: Buffer.alloc(10) },
  ]);
  await expect(chosen).toHaveText('sig.png');
  await form.send.click();
  await expect(form.submitted).toHaveText('attachments=a.txt&signature=sig.png');
  await form.reset.click();
  await expect(chosen).toHaveCount(0);
});

test('FileUpload token disclosure keeps hidden files in native validation and submission', async ({
  page,
}) => {
  const form = upload(page);
  await section(page).getByRole('checkbox', { name: 'Collapse attachment list' }).check();
  await form.picker.setInputFiles([
    text('first.txt'),
    text('second.txt'),
    { name: 'invalid.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10) },
  ]);

  const more = section(page).getByRole('button', { name: 'Show 2 more', exact: true });
  const fewer = section(page).getByRole('button', { name: 'Show fewer', exact: true });
  await expect(form.tokens).toHaveCount(1);
  await expect(more).toHaveAttribute('aria-expanded', 'false');
  expect(await formFiles(page)).toEqual(['first.txt', 'second.txt', 'invalid.pdf']);
  expect(await validity(page)).toEqual({ customError: true, valueMissing: false });

  await more.press('Enter');
  await expect(fewer).toBeFocused();
  await expect(fewer).toHaveAttribute('aria-expanded', 'true');
  await expect(form.tokens).toHaveCount(3);
  const invalid = form.remove('invalid.pdf');
  await expect(invalid).toHaveAccessibleDescription(/Not an accepted type/);
  await invalid.press('Enter');
  await expect(form.remove('second.txt')).toBeFocused();
  await expect(form.region).toBeEmpty();

  await fewer.press('Space');
  await expect(form.tokens).toHaveCount(1);
  const oneMore = section(page).getByRole('button', { name: 'Show 1 more', exact: true });
  await expect(oneMore).toBeFocused();
  await form.send.click();
  await expect(form.submitted).toHaveText(
    'attachments=first.txt&attachments=second.txt&signature=',
  );
});

test('same-name file tokens keep distinct remove names through expansion and collapse', async ({
  page,
}) => {
  const fixture = section(page).getByTestId('standalone-file-tokens');
  await fixture.locator('summary').click();
  await fixture
    .getByLabel('Choose preview files')
    .setInputFiles([text('same.txt', 10), text('other.txt'), text('same.txt', 20)]);

  const first = fixture.getByRole('button', { name: 'Remove same.txt (1)', exact: true });
  const third = fixture.getByRole('button', { name: 'Remove same.txt (3)', exact: true });
  const toggle = fixture.getByRole('button', { name: 'Show 2 more', exact: true });
  await expect(first).toHaveAccessibleDescription(/10 byte/);
  await expect(third).toHaveCount(0);
  await toggle.press('Enter');
  await expect(first).toBeVisible();
  await expect(third).toHaveAccessibleDescription(/20 byte/);

  const fewer = fixture.getByRole('button', { name: 'Show fewer', exact: true });
  await expect(fewer).toBeFocused();
  await fewer.press('Space');
  await expect(first).toBeVisible();
  await expect(third).toHaveCount(0);

  await first.press('Enter');
  await expect(
    fixture.getByRole('button', { name: 'Remove other.txt', exact: true }),
  ).toBeFocused();
  await fixture.getByRole('button', { name: 'Show 1 more', exact: true }).press('Enter');
  const remaining = fixture.getByRole('button', { name: 'Remove same.txt', exact: true });
  await expect(remaining).toHaveAccessibleDescription(/20 byte/);
});

test('the compact standalone picker opens by keyboard and omits a disabled signature', async ({
  page,
}) => {
  const form = upload(page);
  const face = section(page).locator('.hielo-file-input .hielo-file-picker__face');
  const chosen = section(page).locator('.hielo-file-input__chosen');
  const disable = section(page).getByRole('checkbox', { name: 'Disable signature picker' });

  await chooseAppearance(page, 'light', 'comfortable');
  await expect(face).toBeVisible();
  const height = () => face.evaluate((element) => element.getBoundingClientRect().height);
  const comfortable = await height();
  await chooseAppearance(page, 'light', 'compact');
  await expect(face).toBeVisible();
  expect(await height()).toBeLessThan(comfortable);

  await form.picker.focus();
  await pressTab(page);
  await expect(form.signature).toBeFocused();
  await expect(form.signature).toHaveAccessibleName('Signature');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 10_000 }),
    form.signature.press('Space'),
  ]);
  expect(await chooser.element().getAttribute('name')).toBe('signature');
  await chooser.setFiles({
    name: 'sig.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(10),
  });
  await expect(chosen).toHaveText('sig.png');

  const signatureInForm = () =>
    section(page)
      .locator('form')
      .evaluate((form: HTMLFormElement) =>
        new FormData(form).getAll('signature').map((entry) => (entry as File).name),
      );

  expect(await signatureInForm()).toEqual(['sig.png']);
  await disable.check();
  await expect(form.signature).toBeDisabled();
  await form.picker.focus();
  await pressTab(page);
  await expect(form.reset).toBeFocused();
  expect(await signatureInForm()).toEqual([]);

  await disable.uncheck();
  await expect(form.signature).toBeEnabled();
  expect(await signatureInForm()).toEqual(['sig.png']);
});

test('readonly file tokens keep named controls and keyboard expansion without removing files', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const files = [text('a.txt'), text('b.txt')];
  const tolerance = 1;
  const form = upload(page);
  const uploadTokens = section(page)
    .locator('form')
    .getByRole('list', { name: 'Files', exact: true })
    .getByRole('listitem');
  await form.picker.setInputFiles(files);
  await expect(uploadTokens).toContainText(['a.txt', 'b.txt']);
  const uploadFirst = (await uploadTokens.nth(0).boundingBox())!;
  const uploadSecond = (await uploadTokens.nth(1).boundingBox())!;
  expect(Math.abs(uploadSecond.y - uploadFirst.y)).toBeLessThanOrEqual(tolerance);
  expect(uploadSecond.x).toBeGreaterThanOrEqual(uploadFirst.x + uploadFirst.width - tolerance);

  const fixture = section(page).getByTestId('standalone-file-tokens');
  await fixture.locator('summary').click();
  await fixture.getByLabel('Choose preview files').setInputFiles(files);
  const previewTokens = fixture
    .getByRole('list', { name: 'Preview files', exact: true })
    .getByRole('listitem');
  await expect(previewTokens).toContainText(['a.txt']);
  const readonly = fixture.getByRole('checkbox', { name: 'Read-only tokens' });
  const disable = fixture.getByRole('checkbox', { name: 'Disable removal' });
  const first = fixture.getByRole('button', { name: 'Remove a.txt' });
  const second = fixture.getByRole('button', { name: 'Remove b.txt' });

  await readonly.check();
  await expect(first).toHaveAttribute('aria-disabled', 'true');
  await expect(first).not.toHaveAttribute('disabled');
  await expect(first).toHaveAccessibleDescription(/a\.txt/);
  await first.focus();
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(first).toBeVisible();

  const more = fixture.getByRole('button', { name: /Show .*more/i });
  await pressTab(page);
  await expect(more).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(second).toHaveAttribute('aria-disabled', 'true');
  const fewer = fixture.getByRole('button', { name: 'Show fewer' });
  await expect(fewer).toHaveAttribute('aria-expanded', 'true');
  await expect(previewTokens).toContainText(['a.txt', 'b.txt']);
  const previewFirst = (await previewTokens.nth(0).boundingBox())!;
  const previewSecond = (await previewTokens.nth(1).boundingBox())!;
  const toggle = (await fewer.boundingBox())!;
  expect(
    previewSecond.y,
    'the second preview token should start below the first',
  ).toBeGreaterThanOrEqual(previewFirst.y + previewFirst.height - tolerance);
  expect(Math.abs(previewSecond.x - previewFirst.x)).toBeLessThanOrEqual(tolerance);
  expect(toggle.y).toBeGreaterThanOrEqual(previewSecond.y + previewSecond.height - tolerance);

  await disable.check();
  await expect(first).toHaveAttribute('disabled');
  await expect(first).not.toHaveAttribute('aria-disabled');
  await fewer.press('Enter');
  await expect(second).toHaveCount(0);
  await expect(more).toHaveAttribute('aria-expanded', 'false');

  await disable.uncheck();
  await readonly.uncheck();
  await first.press('Enter');
  await expect(first).toHaveCount(0);
  await expect(second).toBeFocused();
});

test('standalone thumbnails are decorative and release URLs as visible tokens change', async ({
  page,
}) => {
  const fixture = page.getByTestId('standalone-file-tokens');
  await fixture.getByText('Standalone file tokens', { exact: true }).click();
  const picker = fixture.getByLabel('Choose preview files');
  const previews = fixture.getByRole('checkbox', { name: 'Show previews' });
  const tokens = fixture.getByRole('checkbox', { name: 'Show tokens' });
  const thumbnail = (name: string) =>
    fixture.getByRole('listitem').filter({ hasText: name }).locator('img');
  const remove = (name: string) =>
    fixture.getByRole('button', { name: `Remove ${name}`, exact: true });
  const { active, liveNames } = await thumbnailUrls(page);
  await picker.setInputFiles([
    image('a.gif'),
    image('b.gif'),
    { name: 'invalid.png', mimeType: 'image/png', buffer: Buffer.from('not an image') },
    { name: 'unsupported.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg/>') },
  ]);
  await expect(thumbnail('a.gif')).toHaveCount(0);
  await expect.poll(liveNames).toEqual([]);

  await previews.check();
  await expect(thumbnail('a.gif')).toBeVisible();
  await expect(thumbnail('a.gif')).toHaveAttribute('alt', '');
  await expect.poll(liveNames).toEqual(['a.gif']);
  await fixture.getByRole('button', { name: 'Show 3 more' }).click();
  await expect(thumbnail('b.gif')).toBeVisible();
  await expect(thumbnail('invalid.png')).toBeHidden();
  await expect(thumbnail('unsupported.svg')).toHaveCount(0);
  await expect(remove('invalid.png')).toBeVisible();
  await expect.poll(liveNames).toEqual(['a.gif', 'b.gif']);

  await fixture.getByRole('button', { name: 'Show fewer' }).click();
  await expect.poll(liveNames).toEqual(['a.gif']);
  await fixture.getByRole('button', { name: 'Show 3 more' }).click();
  await expect(thumbnail('b.gif')).toBeVisible();
  await remove('a.gif').focus();
  await page.keyboard.press('Enter');
  await expect(remove('b.gif')).toBeFocused();
  await expect.poll(liveNames).toEqual(['b.gif']);
  await previews.uncheck();
  await expect.poll(liveNames).toEqual([]);
  await previews.check();
  await expect.poll(liveNames).toEqual(['b.gif']);

  await picker.setInputFiles(image('replacement.gif'));
  await expect(thumbnail('replacement.gif')).toBeVisible();
  await expect.poll(liveNames).toEqual(['replacement.gif']);
  await tokens.uncheck();
  await expect.poll(liveNames).toEqual([]);
  await active.dispose();
});

test('FileUpload forwards previews while submitting and removing its native files', async ({
  page,
}) => {
  const form = upload(page);
  const toggle = section(page).getByRole('checkbox', { name: 'Show attachment previews' });
  const { active, liveNames } = await thumbnailUrls(page);
  const gif = image('image.gif');
  await form.picker.setInputFiles([gif, text('notes.txt')]);
  await expect(form.tokens).toHaveCount(2);
  await expect(form.tokens.locator('img')).toHaveCount(0);
  await expect.poll(liveNames).toEqual([]);

  await toggle.check();
  const preview = form.tokens.filter({ hasText: 'image.gif' }).locator('img');
  await expect(preview).toBeVisible();
  await expect(form.tokens.locator('img')).toHaveCount(1);
  await expect.poll(liveNames).toEqual(['image.gif']);
  const attachments = await section(page)
    .locator('form')
    .evaluate((form: HTMLFormElement) =>
      (new FormData(form).getAll('attachments') as File[]).map((file) => ({
        name: file.name,
        size: file.size,
        type: file.type,
      })),
    );
  expect(attachments).toEqual([
    { name: 'image.gif', size: gif.buffer.length, type: 'image/gif' },
    { name: 'notes.txt', size: 10, type: 'text/plain' },
  ]);
  await form.send.click();
  await expect(form.submitted).toHaveText('attachments=image.gif&attachments=notes.txt&signature=');

  await form.remove('image.gif').focus();
  await page.keyboard.press('Enter');
  await expect(form.remove('notes.txt')).toBeFocused();
  await expect.poll(liveNames).toEqual([]);
  await form.send.click();
  await expect(form.submitted).toHaveText('attachments=notes.txt&signature=');
  await active.dispose();
});
