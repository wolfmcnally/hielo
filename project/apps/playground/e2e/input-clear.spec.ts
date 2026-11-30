import { expect, test, type Page } from '@playwright/test';
import { pressTab } from './fixtures';

// Input's opt-in Clear button on the primitives form example: it reports one input and one
// change at once and no trailing change, keeps focus in the input, never submits the form, and
// is offered only while the user may edit the input.

interface Observed {
  log: string[];
  submits: number;
}

async function open(page: Page) {
  await page.goto('/#/primitives/forms');
  const section = page.locator('#example-forms');
  const prefix = section.getByRole('textbox', { name: 'Object prefix' });
  await expect(prefix).toHaveValue('logs/');
  await expect(prefix).toHaveAccessibleDescription('Lists only objects whose keys start with it.');
  // The owning form records the events that bubble to it and cancels any submission.
  await prefix.evaluate((element) => {
    const input = element as HTMLInputElement;
    const observed: Observed = { log: [], submits: 0 };
    (window as unknown as { observed: Observed }).observed = observed;
    for (const type of ['input', 'change']) {
      input.form!.addEventListener(type, () => observed.log.push(`${type}:${input.value}`));
    }
    input.form!.addEventListener('submit', (event) => {
      event.preventDefault();
      observed.submits += 1;
    });
  });
  return {
    prefix,
    // The same input by name, for states that take it out of the accessibility tree.
    native: section.locator('input[name="prefix"]'),
    clear: section.getByRole('button', { name: 'Clear prefix' }),
    bound: section.getByTestId('prefix-value'),
    committed: section.getByTestId('prefix-committed'),
    observed: () => page.evaluate(() => (window as unknown as { observed: Observed }).observed),
    resetLog: () =>
      page.evaluate(() => {
        (window as unknown as { observed: Observed }).observed.log = [];
      }),
  };
}

for (const start of ['logs/', '']) {
  test(`Clear commits a pending edit's removal once, at once, from ${JSON.stringify(start)}`, async ({
    page,
  }) => {
    const { prefix, clear, bound, committed, observed, resetLog } = await open(page);
    if (start === '') {
      await prefix.fill('');
      await pressTab(page);
      await expect(committed).toHaveText('');
    }
    await prefix.click();
    await page.keyboard.type('x');
    await expect(bound).toHaveText(`${start}x`);
    await resetLog();
    await page.mouse.move(0, 0);
    await clear.click();
    await expect(prefix).toHaveValue('');
    await expect(prefix).toBeFocused();
    await expect(clear).toHaveCount(0);
    await expect(bound).toHaveText('');
    await expect(committed).toHaveText('');
    // Leaving the input commits nothing more, and a later edit is committed as usual.
    await pressTab(page);
    await expect(prefix).not.toBeFocused();
    const { log, submits } = await observed();
    expect(
      log.filter((entry) => entry.startsWith('change:x') || entry.startsWith('change:logs/')),
      'pre-clear commit',
    ).toEqual([]);
    expect(log, 'events of one clear').toEqual(['input:', 'change:']);
    expect(submits).toBe(0);
    expect(
      await prefix.evaluate((input) => [
        ...new FormData((input as HTMLInputElement).form!).entries(),
      ]),
    ).toEqual([['prefix', '']]);
    await prefix.click();
    await page.keyboard.type('a');
    await pressTab(page);
    await expect(committed).toHaveText('a');
    expect((await observed()).log.slice(2)).toEqual(['input:a', 'change:a']);
  });
}

test('Clear works from the keyboard, and a form reset restores the text and the button', async ({
  page,
}) => {
  const { prefix, clear, bound, observed } = await open(page);
  await prefix.focus();
  await pressTab(page);
  await expect(clear).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(prefix).toHaveValue('');
  await expect(prefix).toBeFocused();
  expect((await observed()).submits).toBe(0);
  await prefix.evaluate((input) => (input as HTMLInputElement).form!.reset());
  await expect(prefix).toHaveValue('logs/');
  await expect(bound).toHaveText('logs/');
  await expect(clear).toBeVisible();
});

test('Clear is not offered while the input is unavailable for editing', async ({ page }) => {
  const { native, clear } = await open(page);
  await expect(clear).toBeVisible();
  for (const name of ['disabled', 'readonly', 'hidden', 'inert']) {
    await native.evaluate((input, name) => input.setAttribute(name, ''), name);
    await expect(clear, name).toBeHidden();
    await native.evaluate((input, name) => input.removeAttribute(name), name);
    await expect(clear, name).toBeVisible();
  }
  await native.evaluate((input) => {
    const fieldset = document.createElement('fieldset');
    const wrapper = input.parentElement!;
    wrapper.before(fieldset);
    fieldset.append(wrapper);
    fieldset.disabled = true;
  });
  await expect(clear, 'disabled fieldset').toBeHidden();
});
