import { expect, test, type Locator } from '@playwright/test';
import { expectFocus, openPrimitives, pressTab, wordLines } from './fixtures';

test.beforeEach(async ({ page }) => {
  await openPrimitives(page);
});

test('a reason-disabled submit button is focusable, described, and never submits', async ({
  page,
}) => {
  const buttonExample = page.getByRole('region', { name: 'Button', exact: true });
  const create = buttonExample.getByRole('button', { name: 'Create', exact: true });
  const name = buttonExample.getByRole('textbox', { name: 'Name', exact: true });
  await name.focus();
  await pressTab(page);
  await expectFocus(page, 'button:Create');
  await expect(create).toHaveAttribute('aria-disabled', 'true');
  await expect(create).toHaveAccessibleDescription('Enter a name that is not taken first');
  await expect(page.locator('.hielo-button__reason', { hasText: 'Enter a name' })).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await create.click({ force: true });
  await name.press('Enter');
  await expect(page.getByTestId('submits')).toHaveText('0');
});

test('a loading button ignores activation', async ({ page }) => {
  await page.getByRole('button', { name: 'Start loading' }).click();
  const refresh = page
    .getByRole('region', { name: 'Button', exact: true })
    .getByRole('button', { name: 'Refresh', exact: true });
  await expect(refresh).toHaveAttribute('aria-disabled', 'true');
  await refresh.click({ force: true });
  await refresh.press('Enter');
  await expect(page.getByTestId('saves')).toHaveText('0');
});

test('the reason stays while the pointer moves onto it, and Escape dismisses it', async ({
  page,
}) => {
  const create = page.getByRole('button', { name: 'Create', exact: true });
  const reason = page.locator('.hielo-button__reason', { hasText: 'Enter a name' });
  await create.hover();
  await expect(reason).toBeVisible();
  await reason.hover();
  await page.waitForTimeout(300);
  await expect(reason).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(reason).toBeHidden();
});

test('a reason that appears while the button is focused shows at once', async ({ page }) => {
  const deploy = page.getByRole('button', { name: 'Deploy', exact: true });
  await deploy.focus();
  // Freeze without moving focus, as a background change would.
  await page
    .getByRole('checkbox', { name: 'Freeze deployments' })
    .evaluate((box: HTMLInputElement) => box.click());
  await expect(deploy).toHaveAttribute('aria-disabled', 'true');
  await expect(
    page.locator('.hielo-button__reason', { hasText: 'Deployments are frozen' }),
  ).toBeVisible();
});

test('a natively disabled button is not in the tab order', async ({ page }) => {
  await page
    .getByRole('region', { name: 'Button', exact: true })
    .getByRole('button', { name: 'Refresh', exact: true })
    .focus();
  await pressTab(page);
  await expectFocus(page, 'button:Settings');
});

test('Space toggles a checkbox', async ({ page }) => {
  const box = page.getByRole('checkbox', { name: 'Email me about changes' });
  await box.focus();
  await page.keyboard.press('Space');
  await expect(box).toBeChecked();
  await expect(box).toHaveAccessibleDescription('At most once a day.');
});

for (const start of ['unchecked', 'checked']) {
  test(`a mixed checkbox starting ${start} is checked by Space and reports true once`, async ({
    page,
  }) => {
    const box = page.getByRole('checkbox', { name: `Select all (mixed, ${start})` });
    await expect(box).toBeChecked({ indeterminate: true });
    await box.focus();
    await page.keyboard.press('Space');
    await expect(box).toBeChecked();
    expect(await box.evaluate((input: HTMLInputElement) => input.indeterminate)).toBe(false);
    await expect(page.getByTestId('checkbox-changes')).toHaveText(`${start}:true`);
  });
}

test('a full-width button fills a narrow column and wraps its label inside its border', async ({
  page,
}) => {
  const column = page.getByTestId('full-width-column');
  const buttons = column.locator('button');
  const [sentence, word, constrained] = [buttons.nth(0), buttons.nth(1), buttons.nth(2)];
  const columnWidth = (await column.boundingBox())!.width;
  for (const button of [sentence, word]) {
    expect(Math.abs((await button.boundingBox())!.width - columnWidth)).toBeLessThan(1);
    const overflow = await button
      .locator('.hielo-button__label')
      .evaluate((label) => label.scrollWidth - label.clientWidth);
    expect(overflow, 'label overflows its button').toBeLessThanOrEqual(0);
  }
  expect(await wordLines(sentence, 'Export the selected reports as CSV')).toBeGreaterThan(1);
  expect(await wordLines(word, 'Antidisestablishmentarianism')).toBeGreaterThan(1);
  // A constrained button that is not full width keeps its word whole, as before.
  expect(Math.abs((await constrained.boundingBox())!.width - columnWidth)).toBeLessThan(1);
  const lines = await wordLines(constrained, 'Antidisestablishmentarianism');
  expect(lines, 'a default button broke its word').toBe(1);
});

test('only a submit button submits its form, with its own value, unless it is unavailable', async ({
  page,
}) => {
  const intent = page.getByTestId('intent');
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.getByTestId('previews')).toHaveText('1');
  const remove = page.getByRole('button', { name: 'Delete selected' });
  await remove.focus();
  await expectFocus(page, 'button:Delete selected');
  const owner = await remove.evaluate((button: HTMLButtonElement) => button.form?.id);
  expect(owner).toBe('archive-form');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await remove.click({ force: true });
  await expect(intent).toHaveText('none');
  await page.getByRole('button', { name: 'Archive selected' }).click();
  await expect(intent).toHaveText('archive');
});

/** How far the label's rendered text reaches past the button's border box on either side. */
function textOverhang(button: Locator): Promise<number> {
  return button.evaluate((element) => {
    const label = element.querySelector('.hielo-button__label')!;
    const range = document.createRange();
    range.selectNodeContents(label);
    const text = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return Math.max(box.left - text.left, text.right - box.right);
  });
}

test('a no-wrap button keeps its label on one line inside its border wherever it sits', async ({
  page,
}) => {
  const column = page.getByTestId('no-wrap-column');
  const buttons = column.locator('button');
  const ordinary = buttons.last();
  const sentence = 'Export the selected reports as CSV';
  const columnWidth = (await column.boundingBox())!.width;
  // Constrained, full width, a preserved newline, a flex row with an icon, a loading grid item,
  // and a narrow one in a flex row.
  for (let index = 0; index < 6; index += 1) {
    const button = buttons.nth(index);
    const lines = await button.locator('.hielo-button__label').evaluate((label) => {
      const range = document.createRange();
      range.selectNodeContents(label);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    });
    expect(lines, `no-wrap label ${index} wrapped`).toBe(1);
    expect(await textOverhang(button), `no-wrap label ${index} crosses its border`).toBeLessThan(1);
    expect((await button.boundingBox())!.width).toBeGreaterThan(columnWidth);
  }
  // A button that does not opt in still wraps in the same column.
  expect(await wordLines(ordinary, sentence), 'a default label stopped wrapping').toBeGreaterThan(
    1,
  );
});

// Desktop engines already refuse a drag, double click or triple click that starts on a button,
// so the pointer witness is a drag across the button; touch and trackpad on iPadOS are manual.
test('a drag across a button selects the prose around it but not its label', async ({ page }) => {
  const paragraph = page.getByTestId('inline-button');
  const button = paragraph.getByRole('button', { name: 'Publish', exact: true });
  const label = button.locator('.hielo-button__label');
  await paragraph.scrollIntoViewIfNeeded();
  // From the paragraph's first character to its last.
  const [from, to] = await paragraph.evaluate((root) => {
    const texts: Text[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent?.trim()) texts.push(node as Text);
    }
    const middle = (node: Text, offset: number) => {
      const range = document.createRange();
      range.setStart(node, offset);
      range.setEnd(node, offset + 1);
      const rect = range.getBoundingClientRect();
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    };
    const first = texts[0]!;
    const last = texts[texts.length - 1]!;
    return [
      middle(first, first.textContent!.search(/\S/)),
      middle(last, last.textContent!.trimEnd().length - 1),
    ];
  });
  await page.mouse.move(from!.x - 2, from!.y);
  await page.mouse.down();
  await page.mouse.move(to!.x + 2, to!.y, { steps: 10 });
  await page.mouse.up();
  const selected = await page.evaluate(() => window.getSelection()?.toString() ?? '');
  expect
    .soft(selected, 'the prose around the button was not selected')
    .toContain('Review the draft');
  expect
    .soft(selected, 'the prose around the button was not selected')
    .toContain('when it is ready');
  expect.soft(selected, 'the drag selected the label').not.toContain('Publish');

  const userSelect = (scope: Locator) =>
    scope.evaluate((node) => {
      const style = getComputedStyle(node);
      return style.userSelect || style.getPropertyValue('-webkit-user-select');
    });
  expect.soft(await userSelect(label), 'the label allows selection').toBe('none');
  // The opt-out is the label's own: the native button keeps the inherited behaviour.
  expect.soft(await userSelect(button), 'the whole button opts out').not.toBe('none');
});

test('an aria-disabled button stays focusable and never acts, and acts once available', async ({
  page,
}) => {
  const row = page.getByTestId('narrow-row');
  const back = row.getByRole('button', { name: 'Back', exact: true });
  const step = row.getByTestId('step');
  await expect(back).toHaveAttribute('aria-disabled', 'true');
  await back.focus();
  await expect(back, 'an aria-disabled button left the tab order').toBeFocused();
  await expect(back).not.toHaveAttribute('disabled');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  // Playwright waits for an aria-disabled button to be enabled; force the click past that.
  await back.click({ force: true });
  await expect(step, 'an aria-disabled button ran its click handler').toHaveText('1');
  await row.getByRole('button', { name: 'Step 2', exact: true }).click();
  await expect(back).not.toHaveAttribute('aria-disabled');
  await back.click();
  await expect(step, 'an available button did not act').toHaveText('1');
});

test('a narrow button is square for a digit and narrower than a default one', async ({ page }) => {
  const row = page.getByTestId('narrow-row');
  const narrow = (await row.getByRole('button', { name: 'Step 1', exact: true }).boundingBox())!;
  const normal = (await row.getByTestId('default-digit').boundingBox())!;
  expect(Math.abs(narrow.width - narrow.height), 'narrow is not square').toBeLessThanOrEqual(1);
  expect(narrow.width, 'narrow is not narrower than default').toBeLessThan(normal.width - 1);
});

test('aria-current alone leaves a button its ordinary look', async ({ page }) => {
  const row = page.getByTestId('narrow-row');
  const current = row.getByRole('button', { name: 'Step 1', exact: true });
  await expect(current).toHaveAttribute('aria-current', 'step');
  const look = (button: Locator) =>
    button.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.backgroundColor, style.color, style.borderColor];
    });
  expect(await look(current), 'aria-current changed the button look').toEqual(
    await look(row.getByRole('button', { name: 'Step 2', exact: true })),
  );
});
