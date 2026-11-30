import { expect, test, type Locator, type Page } from '@playwright/test';
import { pressTab } from './fixtures';

// The form fields and controls in a browser: native submission without scripts, a strict
// content security policy, native reset with bound state, errors announced once, and the
// whole form by keyboard. `forms.html` is the playground's form example rendered by
// svelte/server under a strict policy, then hydrated; the primitives page mounts it on the
// client alone.

const INITIAL = {
  name: '',
  notes: '',
  region: 'eu-west',
  locking: false,
  publicAccess: true,
  retention: 29,
};

/** The form example's controls, within its own section or page. */
function controls(scope: Page | Locator) {
  return {
    name: scope.getByRole('textbox', { name: 'Station', exact: true }),
    notes: scope.getByRole('textbox', { name: 'Notes' }),
    region: (label: string) => scope.getByRole('radio', { name: label }),
    versioning: scope.getByRole('checkbox', { name: 'Keep every version' }),
    locking: scope.getByRole('checkbox', { name: 'Lock objects against deletion' }),
    publicAccess: scope.getByRole('switch', { name: 'Public access' }),
    retention: scope.getByRole('slider', { name: 'Retention (days)' }),
    output: scope.locator('.hielo-slider:has(input[name="retention"]) output'),
    reset: scope.getByRole('button', { name: 'Reset', exact: true }),
    create: scope.getByRole('button', { name: 'Add station' }),
    values: scope.getByTestId('form-values'),
    submitted: scope.getByTestId('form-submitted'),
  };
}

async function openHydrated(page: Page): Promise<void> {
  await page.goto('/forms.html');
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
}

function openMounted(page: Page): Promise<unknown> {
  return page.goto('/#/primitives/forms');
}

const section = (page: Page) => page.locator('#example-forms');

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('an inline Input label wraps, focuses and preserves native form data', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto('/forms.html');
    const input = page.getByRole('textbox', { name: 'Object prefix', exact: true });
    const label = page.locator('label').filter({ hasText: /^Object prefix$/ });
    const field = page.locator('.hielo-form-field--inline').filter({ has: input });
    await expect(input).toHaveAccessibleDescription('Lists only objects whose keys start with it.');

    const wideLabel = (await label.boundingBox())!;
    const wideInput = (await input.boundingBox())!;
    expect(wideLabel.x + wideLabel.width, 'caption precedes the textbox').toBeLessThan(wideInput.x);
    const labelMiddle = wideLabel.y + wideLabel.height / 2;
    expect(labelMiddle, 'caption shares the textbox row').toBeGreaterThan(wideInput.y);
    expect(labelMiddle).toBeLessThan(wideInput.y + wideInput.height);

    await label.click();
    await expect(input).toBeFocused();
    await input.fill('ready/');
    await page.setViewportSize({ width: 300, height: 800 });
    const narrowLabel = (await label.boundingBox())!;
    const narrowInput = (await input.boundingBox())!;
    const narrowField = (await field.boundingBox())!;
    expect(narrowLabel.y + narrowLabel.height, 'caption stacks above the textbox').toBeLessThan(
      narrowInput.y,
    );
    expect(narrowInput.x).toBeGreaterThanOrEqual(narrowField.x - 0.5);
    expect(narrowInput.x + narrowInput.width).toBeLessThanOrEqual(
      narrowField.x + narrowField.width + 0.5,
    );
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('ready/');
    expect(
      await input.evaluate((node) => [...new FormData((node as HTMLInputElement).form!)]),
    ).toEqual([['prefix', 'ready/']]);
  });

  test('horizontal radios wrap while preserving native navigation and the named value', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto('/forms.html');
    const vertical = page.getByRole('radiogroup', { name: 'Region', exact: true });
    const horizontal = page.getByRole('radiogroup', { name: 'Replication mode' });
    // Measured through Playwright rather than evaluateAll: in Playwright 1.65.1's Firefox an
    // evaluateAll within a radiogroup named by aria-labelledby crashes the page at the next query.
    const locations = async (group: Locator) =>
      Promise.all(
        (await group.getByRole('radio').all()).map(async (radio) => {
          const { x, y } = (await radio.boundingBox())!;
          return { left: Math.round(x), top: Math.round(y) };
        }),
      );
    const [verticalFirst, verticalSecond] = await locations(vertical);
    const [wideFirst, wideSecond] = await locations(horizontal);
    expect(verticalSecond!.top).toBeGreaterThan(verticalFirst!.top);
    expect(verticalSecond!.left).toBe(verticalFirst!.left);
    expect(wideSecond!.top).toBe(wideFirst!.top);
    expect(wideSecond!.left).toBeGreaterThan(wideFirst!.left);

    await page.setViewportSize({ width: 300, height: 800 });
    const [narrowFirst, narrowSecond] = await locations(horizontal);
    expect(narrowSecond!.top).toBeGreaterThan(narrowFirst!.top);
    expect(narrowSecond!.left).toBe(narrowFirst!.left);

    const asyncMode = horizontal.getByRole('radio', {
      name: 'Asynchronous replication',
      exact: true,
    });
    const syncMode = horizontal.getByRole('radio', {
      name: 'Synchronous replication',
      exact: true,
    });
    await expect(asyncMode).toBeChecked();
    await asyncMode.focus();
    await page.keyboard.press('ArrowRight');
    await expect(syncMode).toBeChecked();
    await expect(syncMode).toBeFocused();
    expect(
      await horizontal.evaluate((element) =>
        new FormData(element.closest('form')!).get('replication'),
      ),
    ).toBe('sync');
    // Back, not on past the end: WebKit's native arrows stop at the last enabled radio.
    await page.keyboard.press('ArrowLeft');
    await expect(asyncMode).toBeChecked();
    await expect(asyncMode).toBeFocused();
    await expect(
      horizontal.getByRole('radio', { name: 'Replicas disabled by policy', exact: true }),
    ).toHaveAttribute('disabled');

    const sort = page.locator('[role="radiogroup"]:has(input[name="sort"])');
    await expect(sort).toHaveAccessibleName('Sort order');
    await page.getByRole('link', { name: 'Jump to sort order', exact: true }).click();
    await expect(page).toHaveURL(/\/forms\.html#sort-order$/);
    await expect(
      sort.and(page.locator(':target')),
      'native fragment targets the sort group',
    ).toHaveCount(1);
  });

  test('joined controls touch within rows, wrap with space and keep native focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto('/forms.html');
    const vertical = page.getByRole('group', { name: 'Protection', exact: true });
    const spaced = page.getByRole('group', { name: 'Destination regions', exact: true });
    const joined = page.getByRole('group', { name: 'Replica regions', exact: true });
    const asia = joined.getByRole('checkbox', { name: 'Replicate to Asia Pacific', exact: true });
    const action = joined.getByRole('button', { name: 'Replica help', exact: true });
    const boxes = (group: Locator) =>
      group.evaluate((element) =>
        Array.from(element.children, (child) => {
          const { left, right, top, bottom } = child.getBoundingClientRect();
          return { left, right, top, bottom };
        }),
      );
    const gap = await vertical.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).getPropertyValue('--hielo-space-3')),
    );
    expect(gap).toBeGreaterThan(0);
    const [stackFirst, stackSecond] = await boxes(vertical);
    expect(stackSecond!.top - stackFirst!.bottom).toBeCloseTo(gap, 0);
    expect(stackSecond!.left).toBeCloseTo(stackFirst!.left, 0);
    expect(await spaced.evaluate((element) => getComputedStyle(element).columnGap)).toBe(
      `${gap}px`,
    );

    const wide = await boxes(joined);
    expect(wide).toHaveLength(4);
    for (const [index, item] of wide.slice(1).entries()) {
      expect(item.top, 'all items share the wide row').toBeCloseTo(wide[0]!.top, 0);
      expect(item.left - wide[index]!.right, 'joined neighbors touch').toBeCloseTo(0, 0);
    }

    await asia.focus();
    await pressTab(page);
    await expect(action).toBeFocused();
    expect(
      await action.evaluate((element) => {
        const style = getComputedStyle(element);
        return (
          element.matches(':focus-visible') &&
          style.outlineStyle !== 'none' &&
          Number.parseFloat(style.outlineWidth) > 0 &&
          style.zIndex === '1'
        );
      }),
      'the keyboard focus ring can paint above a touching neighbor',
    ).toBe(true);

    await page.setViewportSize({ width: 300, height: 800 });
    const narrow = await boxes(joined);
    const firstRow = narrow.filter((item) => item.top < narrow[0]!.bottom);
    expect(firstRow.length, 'the group wraps at 300px').toBeLessThan(narrow.length);
    const firstWrapped = narrow[firstRow.length]!;
    expect(firstWrapped.left, 'wrapped controls begin at the group edge').toBeCloseTo(
      firstRow[0]!.left,
      0,
    );
    expect(firstWrapped.top - Math.max(...firstRow.map((item) => item.bottom))).toBeCloseTo(gap, 0);
    expect(narrow.at(-1)!.top, 'the action wraps').toBeGreaterThan(narrow[0]!.top);
    await expect(action).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(asia).toBeFocused();
    await pressTab(page);
    await expect(action).toBeFocused();

    // The page itself is wider than 300px because of the long values line. Check the group.
    expect(
      await joined.evaluate((element) => ({
        right: element.getBoundingClientRect().right <= 300,
        overflow: element.scrollWidth - element.clientWidth,
      })),
    ).toEqual({ right: true, overflow: 0 });

    await joined.getByRole('checkbox', { name: 'Replicate to US', exact: true }).check();
    expect(
      await joined.evaluate((element) => new FormData(element.closest('form')!).getAll('replica')),
    ).toEqual(['us']);
  });

  test('a compact field captions the group while its checkboxes work natively', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 300, height: 800 });
    await page.goto('/forms.html');

    const form = page.getByRole('form', { name: 'Replica regions', exact: true });
    const group = form.getByRole('group', { name: 'Destination regions', exact: true });
    const info = form.getByRole('link', { name: 'Replica help', exact: true });
    const europe = group.getByRole('checkbox', { name: 'Replicate to Europe', exact: true });
    const us = group.getByRole('checkbox', { name: 'Replicate to US', exact: true });
    const asia = group.getByRole('checkbox', { name: 'Replicate to Asia Pacific', exact: true });
    const reset = form.getByRole('button', { name: 'Reset destinations', exact: true });
    const save = form.getByRole('button', { name: 'Save destinations', exact: true });

    await expect(group).toHaveAttribute('id', 'compact-regions');
    await expect(group).toHaveAccessibleDescription(
      /Choose the regions that should keep a copy of your data\..*Regional charges may apply\./,
    );
    await expect(group).not.toHaveAttribute('aria-invalid', 'true');
    await expect(form.getByText('Regional charges may apply.', { exact: true })).toBeVisible();
    await expect(europe).toHaveAccessibleDescription('Lowest cost');
    await expect(us).toHaveAccessibleDescription('');
    await expect(asia).toBeDisabled();
    await expect(asia).toBeChecked();
    await expect(info).toBeVisible();
    await expect(info).toHaveAttribute('href', '#compact-region-guidance');

    const caption = form.getByText('Destination regions', { exact: true });
    await expect(caption).toHaveCount(1);
    await expect(caption).toBeVisible();
    const namingId = await group.getAttribute('aria-labelledby');
    expect(namingId).toBeTruthy();
    await expect(caption).toHaveAttribute('id', namingId!);

    const field = form.locator('.hielo-form-field--inline');
    const fieldBox = (await field.boundingBox())!;
    const captionBox = (await caption.boundingBox())!;
    const groupBox = (await group.boundingBox())!;
    expect(fieldBox.x).toBeGreaterThanOrEqual(0);
    expect(fieldBox.x + fieldBox.width).toBeLessThanOrEqual(300);
    expect(groupBox.x).toBeGreaterThanOrEqual(fieldBox.x);
    expect(groupBox.x + groupBox.width).toBeLessThanOrEqual(fieldBox.x + fieldBox.width);
    expect(captionBox.y + captionBox.height).toBeLessThanOrEqual(groupBox.y);
    expect(await group.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);

    await page.setViewportSize({ width: 1000, height: 800 });
    const wideCaption = (await caption.boundingBox())!;
    const wideGroup = (await group.boundingBox())!;
    expect(wideCaption.x + wideCaption.width).toBeLessThan(wideGroup.x);
    expect(wideCaption.y).toBeLessThan(wideGroup.y + wideGroup.height);
    expect(wideCaption.y + wideCaption.height).toBeGreaterThan(wideGroup.y);

    await info.focus();
    await pressTab(page);
    await expect(europe).toBeFocused();
    await pressTab(page);
    await expect(us).toBeFocused();
    await page.keyboard.press('Space');
    await expect(us).toBeChecked();
    await pressTab(page);
    await expect(reset).toBeFocused();
    await reset.click();
    await expect(us).not.toBeChecked();
    await expect(europe).toBeChecked();

    await group.getByText('Replicate to US', { exact: true }).click();
    await expect(us).toBeChecked();
    await save.click();
    await page.waitForURL(/\?destination=/);
    expect(new URL(page.url()).searchParams.getAll('destination')).toEqual(['eu', 'us']);
  });

  test('a read-only group keeps its choice focusable and submitted', async ({ page }) => {
    await page.goto('/forms.html');
    const storage = page.getByRole('radiogroup', { name: 'Reading state', exact: true });
    const raw = storage.getByRole('radio', { name: 'Raw', exact: true });
    await expect(storage).toHaveAttribute('aria-readonly', 'true');
    await page.getByRole('radio', { name: 'Asynchronous replication', exact: true }).focus();
    await pressTab(page);
    await expect(raw).toBeFocused();
    for (const key of ['ArrowDown', 'ArrowUp']) {
      await page.keyboard.press(key);
      await expect(raw).toBeChecked();
      await expect(raw).toBeFocused();
    }
    // Forced: Playwright waits for a label's control to be enabled, and this one never is.
    await storage.getByText('Archive', { exact: true }).click({ force: true });
    await expect(raw).toBeChecked();
    expect(
      await storage.evaluate((element) =>
        new FormData(element.closest('form')!).getAll('storage').join(),
      ),
    ).toBe('raw');
  });

  test('the form submits every named control natively, chosen by keyboard', async ({ page }) => {
    await page.goto('/forms.html');
    const form = controls(page);
    await form.name.focus();
    await page.keyboard.type('logs-2026');
    await pressTab(page);
    await page.keyboard.type('Audit');
    await pressTab(page);
    await expect(form.region('Europe (Ireland)')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(form.region('US East (Virginia)')).toBeChecked();
    await form.retention.focus();
    await page.keyboard.press('ArrowRight');
    await form.name.focus();
    await page.keyboard.press('Enter');
    await page.waitForURL(/\?/);
    // Exactly the named values: the switch that is on sends its value; the unchecked box and
    // the disabled radio send nothing.
    expect([...new URL(page.url()).searchParams]).toEqual([
      ['name', 'logs-2026'],
      ['notes', 'Audit'],
      ['region', 'us-east'],
      ['versioning', 'on'],
      ['public', 'on'],
      ['retention', '36'],
    ]);
  });
});

test('adaptive controls retain focus when their container narrows', async ({ page }) => {
  await openHydrated(page);
  const group = page.getByRole('group', { name: 'Public access', exact: true });
  const first = group.getByRole('checkbox', { name: 'Raw', exact: true });
  const second = group.getByRole('checkbox', { name: 'Archive', exact: true });
  const width = (inlineSize: string) =>
    group.evaluate((node, value) => {
      node.style.inlineSize = value;
    }, inlineSize);
  const sameRow = async () => {
    const [a, b] = await Promise.all([first.boundingBox(), second.boundingBox()]);
    return a !== null && b !== null && Math.abs(a.y - b.y) < 2;
  };
  await width('36rem');
  await expect.poll(sameRow).toBe(true);
  await second.focus();
  await width('28rem');
  await expect.poll(sameRow).toBe(false);
  await expect(second).toBeFocused();
  expect(await group.evaluate((node) => node.scrollWidth)).toBeLessThanOrEqual(
    await group.evaluate((node) => node.clientWidth),
  );
  await pressTab(page, { shift: true });
  await expect(first).toBeFocused();
  await width('36rem');
  await expect.poll(sameRow).toBe(true);
  await expect(first).toBeFocused();
});

test('a form header precedes its fields, validation and native submit action', async ({ page }) => {
  await openHydrated(page);
  const form = page.getByRole('form', { name: 'Add station', exact: true });
  const heading = form.getByRole('heading', { level: 2, name: 'Add station' });
  const name = controls(form).name;
  const create = controls(form).create;
  await expect(heading).toBeVisible();
  await form.evaluate((node) => {
    node.addEventListener('submit', (event) => {
      const submitter = (event as SubmitEvent).submitter;
      node.setAttribute('data-observed-submitter', submitter?.textContent?.trim() ?? '');
    });
  });
  await name.fill('no');
  await name.press('Enter');
  const error = form.getByText('Fix the highlighted field to add the station.', { exact: true });
  await expect(error).toBeVisible();
  await expect(form).toHaveAttribute('data-observed-submitter', 'Add station');
  const ids = await Promise.all(
    [heading, name, error, create].map((node, index) =>
      node.evaluate((element, id) => {
        element.setAttribute('data-proof-order', String(id));
        return String(id);
      }, index),
    ),
  );
  // Only this form's nodes carry the mark. Found from the page: in Playwright 1.65.1's Firefox an
  // evaluateAll within a form found by its name crashes the page.
  expect(
    await page
      .locator('[data-proof-order]')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-proof-order'))),
  ).toEqual(ids);
  await name.fill('real-station');
  await name.press('Enter');
  await expect(error).toBeHidden();
  await expect(page.getByTestId('form-submitted')).toContainText('name=real-station');
});

test('the replica action follows the checkboxes and shows help without submitting', async ({
  page,
}) => {
  await openHydrated(page);
  const group = page.getByRole('group', { name: 'Replica regions', exact: true });
  const europe = group.getByRole('checkbox', { name: 'Replicate to Europe', exact: true });
  const us = group.getByRole('checkbox', { name: 'Replicate to US', exact: true });
  const asia = group.getByRole('checkbox', { name: 'Replicate to Asia Pacific', exact: true });
  const action = group.getByRole('button', { name: 'Replica help', exact: true });
  const form = page.locator('form').filter({ has: group });
  const guidance = form.getByText('Choose the regions that should keep a copy of your data.', {
    exact: true,
  });
  await form.evaluate((element) => {
    element.addEventListener('submit', (event) => {
      // Keep the page available to inspect the failing submission.
      event.preventDefault();
      element.setAttribute('data-submit-observed', 'true');
    });
  });
  const url = page.url();
  await expect(guidance).toBeHidden();
  await europe.focus();
  await pressTab(page);
  await expect(us).toBeFocused();
  await page.keyboard.press('Space');
  await pressTab(page);
  await expect(asia).toBeFocused();
  await pressTab(page);
  await expect(action).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await form.getAttribute('data-submit-observed'), 'replica help dispatched submit').toBe(
    null,
  );
  await expect(action).toHaveAttribute('type', 'button');
  await expect(guidance).toBeVisible();
  await expect(action).toBeFocused();
  await expect(page).toHaveURL(url);
  expect(
    await form.evaluate((element) => new FormData(element as HTMLFormElement).getAll('replica')),
  ).toEqual(['us']);
  await pressTab(page);
  await expect(form.getByRole('button', { name: 'Restore defaults' })).toBeFocused();
});

test('a radio group names the region it controls, which follows the choice', async ({ page }) => {
  await openHydrated(page);
  const replication = page.getByRole('radiogroup', { name: 'Replication mode', exact: true });
  await expect(replication).toHaveAttribute('aria-controls', 'replication-detail');
  const detail = page.locator('#replication-detail');
  await expect(detail).toHaveText('Writes return at once; replicas catch up within seconds.');
  await replication.getByText('Synchronous replication', { exact: true }).click();
  await expect(detail).toHaveText('Every write waits until its replica has it.');
});

test('a radio group is named by its field caption, or by its ariaLabel outside a field', async ({
  page,
  browserName,
}) => {
  await openHydrated(page);
  // Each group found by its radios' form name, so a lost name fails the name assertion itself.
  const group = (name: string) => page.locator(`[role="radiogroup"]:has(input[name="${name}"])`);
  await expect(group('storage')).toHaveAccessibleName('Reading state');
  await expect(group('storage')).toHaveAccessibleDescription(
    "Set by the account's retention policy.",
  );
  await expect(group('sort')).toHaveAccessibleName('Sort order');
  await expect(group('sort')).toHaveAccessibleDescription('');
  await expect(group('sort')).toHaveAttribute('aria-required', 'true');

  // The required state is native too: nothing chosen leaves every radio missing a value.
  const validity = () =>
    page.evaluate(() => {
      const radios = [...document.querySelectorAll<HTMLInputElement>('input[name="sort"]')];
      return [radios.map((radio) => radio.validity.valueMissing), radios[0]!.form!.checkValidity()];
    });
  expect(await validity(), 'unchosen sort radios must be missing a value').toEqual([
    [true, true, true],
    false,
  ]);
  await group('sort').getByText('Size', { exact: true }).click();
  expect(await validity(), 'a chosen sort order must satisfy the form').toEqual([
    [false, false, false],
    true,
  ]);

  // Chromium alone exposes its own accessibility tree to automation.
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as {
      nodes: {
        role?: { value: string };
        name?: { value: string };
        properties?: { name: string; value: { value: unknown } }[];
      }[];
    };
    const tree = nodes
      .filter((node) => node.role?.value === 'radiogroup')
      .map((node) => ({
        name: node.name?.value,
        required: node.properties?.find((property) => property.name === 'required')?.value.value,
      }));
    expect(tree, 'Chromium accessibility tree radiogroups').toContainEqual({
      name: 'Sort order',
      required: true,
    });
    expect(tree, 'Chromium accessibility tree radiogroups').toContainEqual({
      name: 'Reading state',
      required: false,
    });
  }
});

test('a radio group checks its name on every change, refusing an unnamed or doubly named group', async ({
  page,
}) => {
  await openHydrated(page);
  const probe = page.locator('#radio-label-probe');
  const standalone = probe.locator('.probe-standalone');
  await expect(standalone.getByRole('radiogroup')).toHaveAccessibleName('Sort direction');
  await standalone.getByRole('button', { name: 'Rename' }).click();
  await expect(standalone.getByRole('radiogroup')).toHaveAccessibleName('Sort order direction');
  await standalone.getByRole('button', { name: 'Clear the name' }).click();
  await expect(standalone.locator('.probe-refusal')).toHaveText(
    'RadioGroup outside a FormField needs a nonblank ariaLabel',
  );
  await expect(standalone.getByRole('radiogroup')).toHaveCount(0);

  const captioned = probe.locator('.probe-captioned');
  await expect(captioned.getByRole('radiogroup')).toHaveAccessibleName('Direction');
  await captioned.getByRole('button', { name: 'Name the captioned group' }).click();
  await expect(captioned.locator('.probe-refusal')).toHaveText(
    'RadioGroup takes ariaLabel only outside a FormField, whose caption names it',
  );
  await expect(captioned.getByRole('radiogroup')).toHaveCount(0);
});

test('a renamed radio group remains a native fragment target and keeps its selected radio', async ({
  page,
}) => {
  await openHydrated(page);
  const probe = page.locator('#radio-label-probe .probe-fragment');
  const group = probe.locator('[role="radiogroup"]');
  const radio = group.locator('input[type="radio"][value="desc"]');
  const link = probe.getByRole('link', { name: 'Jump to the direction choices' });
  await expect(page.locator('#probe-direction')).toHaveCount(1);
  await expect(group).toHaveAttribute('id', 'probe-direction');
  await radio.check();
  const groupNode = await group.evaluateHandle((element) => element);
  const radioNode = await radio.evaluateHandle((element) => element);

  await probe.getByRole('button', { name: 'Rename the direction ID' }).click();
  await expect(link).toHaveAttribute('href', '#probe-direction-renamed');
  await link.click();
  await expect(page).toHaveURL(/\/forms\.html#probe-direction-renamed$/);
  expect(
    await page.evaluate((original) => document.querySelector(':target') === original, groupNode),
    'The browser fragment must target the original radiogroup',
  ).toBe(true);
  await expect(page.locator('#probe-direction')).toHaveCount(0);
  expect(
    await radio.evaluate(
      (element, original) => element === original && (element as HTMLInputElement).checked,
      radioNode,
    ),
  ).toBe(true);
});

test('locking a changed storage class keeps the new choice, and reset restores the default', async ({
  page,
}) => {
  await openHydrated(page);
  const storage = page.getByRole('radiogroup', { name: 'Reading state', exact: true });
  const radio = (name: string) => storage.getByRole('radio', { name, exact: true });
  const lock = page.getByRole('checkbox', { name: 'Locked by policy', exact: true });
  const submitted = () =>
    storage.evaluate((element) => new FormData(element.closest('form')!).getAll('storage').join());
  await lock.uncheck();
  await expect(storage).not.toHaveAttribute('aria-readonly');
  await storage.getByText('Archive', { exact: true }).click();
  await lock.check();
  await expect(radio('Archive')).toBeChecked();
  await expect(radio('Archive')).toBeEnabled();
  await expect(radio('Raw')).toBeDisabled();
  expect(await submitted()).toBe('archive');

  await page.getByRole('button', { name: 'Restore defaults', exact: true }).click();
  await expect(radio('Raw')).toBeChecked();
  await expect(radio('Raw')).toBeEnabled();
  await expect(radio('Archive')).toBeDisabled();
  await expect(lock).toBeChecked();
  expect(await submitted()).toBe('raw');
});

/** The policy form's read-only slider, its visible value and the value its form submits. */
function replicas(page: Page) {
  const slider = page.getByRole('slider', { name: 'Replica count', exact: true });
  return {
    slider,
    lock: page.getByRole('checkbox', { name: 'Locked by policy', exact: true }),
    committed: page.getByTestId('replicas-committed'),
    // Every input and change event that reaches the form, with the value the form held then.
    seen: () =>
      page.evaluate(() => (window as unknown as { replicaEvents: string[] }).replicaEvents),
    watchForm: () =>
      page.evaluate(() => {
        const input = document.querySelector<HTMLInputElement>('input[name="replicas"]')!;
        const log: string[] = [];
        (window as unknown as { replicaEvents: string[] }).replicaEvents = log;
        for (const type of ['input', 'change']) {
          input.form!.addEventListener(type, () =>
            log.push(`${type} ${new FormData(input.form!).get('replicas')}`),
          );
        }
      }),
  };
}

async function expectReplicas(page: Page, value: string, when = ''): Promise<void> {
  const { slider } = replicas(page);
  await expect(slider, `replica range value${when}`).toHaveValue(value);
  await expect(
    page.locator('.hielo-slider:has(input[name="replicas"]) output'),
    `replica output text${when}`,
  ).toHaveText(value);
  await expect(page.getByTestId('replicas-value'), `replica bound value${when}`).toHaveText(value);
  expect(
    await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>('input[name="replicas"]')!;
      return new FormData(input.form!).get('replicas');
    }),
    `replica form value${when}`,
  ).toBe(value);
}

test('a read-only slider stays focusable and submitted while no key, pointer or assistive increment moves it', async ({
  page,
}) => {
  await openHydrated(page);
  const { slider, committed, seen, watchForm } = replicas(page);
  await watchForm();
  await expect(slider).toHaveAttribute('aria-readonly', 'true');
  await expect(slider).toBeEnabled();
  await page.getByRole('radio', { name: 'Raw', exact: true }).focus();
  await pressTab(page);
  await expect(slider).toBeFocused();
  for (const key of ['ArrowRight', 'End', 'PageUp']) {
    await page.keyboard.press(key);
    await expectReplicas(page, '3');
  }
  const box = (await slider.boundingBox())!;
  await page.mouse.click(box.x + box.width - 2, box.y + box.height / 2);
  await expectReplicas(page, '3');
  // As an assistive technology's increment arrives: the value is set and input fires, no key.
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>('input[name="replicas"]')!;
    input.value = '5';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expectReplicas(page, '3');
  expect(await seen(), 'events that reached the form while read-only').toEqual([]);
  await expect(committed, 'committed while read-only').toHaveText('none');
});

test('the parent still sets a read-only slider; unlocked it moves and commits; reset restores it', async ({
  page,
}) => {
  await openHydrated(page);
  const { slider, lock, committed, seen, watchForm } = replicas(page);
  await watchForm();
  await page.getByRole('button', { name: 'Apply the policy maximum', exact: true }).click();
  await expect(slider).toHaveAttribute('aria-readonly', 'true');
  await expectReplicas(page, '5', ' after the parent sets it');
  await lock.uncheck();
  await expect(slider).not.toHaveAttribute('aria-readonly');
  await slider.focus();
  await page.keyboard.press('ArrowLeft');
  await expectReplicas(page, '4');
  await expect(committed).toHaveText('4');
  expect(await seen()).toEqual(expect.arrayContaining(['input 4', 'change 4']));
  await lock.check();
  const writes = Number(await page.getByTestId('replicas-writes').textContent());
  await page.getByRole('button', { name: 'Restore defaults', exact: true }).click();
  await expect(lock).toBeChecked();
  await expectReplicas(page, '3', ' after reset');
  await expect(page.getByTestId('replicas-writes'), 'binding writes per reset').toHaveText(
    String(writes + 1),
  );
});

test('the native Slider thumb reaches measured endpoints and midpoint in either direction', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Measuring the native thumb uses Chromium CDP');
  await openHydrated(page);
  const slider = controls(page).retention;
  const root = slider.locator('..');
  const session = await page.context().newCDPSession(page);
  const { root: documentNode } = await session.send('DOM.getDocument', { depth: 0 });
  const { nodeId } = await session.send('DOM.querySelector', {
    nodeId: documentNode.nodeId,
    selector: 'input[name="retention"]',
  });
  const { node } = await session.send('DOM.describeNode', { nodeId, depth: -1, pierce: true });
  type ShadowNode = {
    backendNodeId: number;
    pseudoType?: string;
    attributes?: string[];
    children?: ShadowNode[];
    shadowRoots?: ShadowNode[];
  };
  function findThumb(candidate: ShadowNode): ShadowNode | undefined {
    if (candidate.pseudoType?.includes('slider-thumb') || candidate.attributes?.includes('thumb'))
      return candidate;
    for (const child of [...(candidate.children ?? []), ...(candidate.shadowRoots ?? [])]) {
      const thumb = findThumb(child);
      if (thumb) return thumb;
    }
  }
  const thumb = findThumb(node);
  expect(thumb, 'Chromium exposed the native range thumb').toBeDefined();
  const thumbBox = async () =>
    (
      await session.send('DOM.getBoxModel', {
        backendNodeId: thumb!.backendNodeId,
      })
    ).model;
  for (const [direction, width, inset] of [
    ['ltr', 280, 8],
    ['rtl', 140, 10],
  ] as const) {
    await root.evaluate(
      (element, settings) => {
        element.setAttribute('dir', settings.direction);
        element.style.inlineSize = `${settings.width + 48}px`;
      },
      { direction, width },
    );
    await slider.evaluate((element, pixels) => {
      element.style.inlineSize = `${pixels}px`;
      element.style.flex = 'none';
    }, width);
    if (inset === 10)
      await root.evaluate((element) =>
        element.style.setProperty('--_hielo-slider-track-inset', '10px'),
      );
    await slider.scrollIntoViewIfNeeded();
    const input = (await slider.boundingBox())!;
    expect(input.width).toBeCloseTo(width, 0);
    for (const [value, fraction] of [
      [1, 0],
      [183, 0.5],
      [365, 1],
    ] as const) {
      const physical = direction === 'rtl' ? 1 - fraction : fraction;
      const x = input.x + inset + physical * (input.width - 2 * inset);
      await page.mouse.click(x, input.y + input.height / 2);
      await expect(slider).toHaveValue(String(value));
      const box = await thumbBox();
      expect(box.width).toBe(2 * inset);
      expect(Math.abs((box.border[0]! + box.border[2]!) / 2 - x)).toBeLessThanOrEqual(1);
      expect(
        await slider.evaluate((element) =>
          new FormData((element as HTMLInputElement).form!).get('retention'),
        ),
      ).toBe(String(value));
    }
  }
  await slider.press('ArrowDown');
  await expect(slider).toHaveValue('358');
  await controls(page).reset.click();
  await expect(slider).toHaveValue('29');
  await session.detach();
});

test('tick marks attach the native list of steps without changing pointer, keys or submission', async ({
  page,
}) => {
  await openHydrated(page);
  const { slider, lock, committed } = replicas(page);
  // The browser draws a tick for each option of the list it resolves from the range.
  expect(
    await page.evaluate(() => {
      const input = document.querySelector<HTMLInputElement>('input[name="replicas"]')!;
      return [...(input.list?.options ?? [])].map((option) => option.value);
    }),
    'options of the list the browser resolves',
  ).toEqual(['1', '2', '3', '4', '5']);
  await lock.uncheck();
  await expect(slider).not.toHaveAttribute('aria-readonly');
  const box = (await slider.boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2);
  await expectReplicas(page, '5', ' after a click near the end');
  await slider.focus();
  await page.keyboard.press('ArrowLeft');
  await expectReplicas(page, '4', ' after ArrowLeft');
  await expect(committed).toHaveText('4');
});

test('Slider reference labels stay inside the track row and leave the slider as its only tab stop', async ({
  page,
}) => {
  await openMounted(page);
  const { slider, lock } = replicas(page);
  const root = slider.locator('..');
  const labelRow = root.locator('.hielo-slider__labels');
  const labels = labelRow.locator('span');
  const marks = root.locator('.hielo-slider__marks span');
  const names = ['1 – Minimum allowed by policy', '3', '5 – Maximum allowed by policy'];

  await expect(labels).toHaveText(names);
  await expect(slider).toHaveAccessibleDescription(
    /Set by the account's retention policy.*1 – Minimum allowed by policy.*3.*5 – Maximum allowed by policy/,
  );
  for (const [direction, width] of [
    ['ltr', 720],
    ['rtl', 150],
  ] as const) {
    await root.evaluate(
      (element, settings) => {
        element.setAttribute('dir', settings.direction);
        element.style.inlineSize = settings.width;
      },
      { direction, width: width + 'px' },
    );
    const track = (await slider.boundingBox())!;
    const row = (await labelRow.boundingBox())!;
    const boxes = await Promise.all((await labels.all()).map((label) => label.boundingBox()));
    for (const [index, candidate] of boxes.entries()) {
      const box = candidate!;
      expect(box.x).toBeGreaterThanOrEqual(row.x - 1);
      expect(box.x + box.width).toBeLessThanOrEqual(row.x + row.width + 1);
      for (const other of boxes.slice(index + 1)) {
        expect(
          box.x + box.width <= other!.x + 1 ||
            other!.x + other!.width <= box.x + 1 ||
            box.y + box.height <= other!.y + 1 ||
            other!.y + other!.height <= box.y + 1,
        ).toBe(true);
      }
      const fraction = direction === 'rtl' ? 1 - index / 2 : index / 2;
      const mark = (await marks.nth(index).boundingBox())!;
      const expected = track.x + 8 + fraction * (track.width - 16);
      // The one-pixel logical border lies beside its anchor. Measure the stroke's distance,
      // allowing one pixel for layout rounding without charging its half-width to the error.
      const right = mark.x + mark.width;
      const distance = Math.max(mark.x - expected, expected - right, 0);
      expect(mark.width).toBe(1);
      expect(
        distance,
        `${direction} mark ${index + 1} at ${expected}px, stroke ${mark.x}–${right}px`,
      ).toBeLessThanOrEqual(1);
    }
    if (width === 150) expect(boxes[2]!.y).toBeGreaterThan(boxes[0]!.y);
  }

  await lock.uncheck();
  await slider.focus();
  await slider.press('ArrowDown');
  await expectReplicas(page, '2');
  await pressTab(page);
  await expect(section(page).getByRole('checkbox', { name: 'Raw', exact: true })).toBeFocused();
});

test('a uniform Slider track keeps its thumb, step marks and native form behavior', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Slider paint witness uses Chromium');
  await page.setViewportSize({ width: 390, height: 844 });
  await openMounted(page);
  const { slider, lock, committed } = replicas(page);
  await expectReplicas(page, '3');
  await expect(slider).toHaveAttribute('aria-readonly', 'true');

  const screenshot = await slider.screenshot({ scale: 'css' });
  const paint = await page.evaluate(async (encoded) => {
    const png = Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([png], { type: 'image/png' }));
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(bitmap, 0, 0);
    const { width, height } = canvas;
    const midX = Math.floor(width / 2);
    const midY = Math.floor(height / 2);
    const pixel = (x: number, y: number) =>
      Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3)).join(',');
    const left = pixel(Math.floor(width / 4), midY);
    const right = pixel(Math.floor((width * 3) / 4), midY);
    const thumb = pixel(midX, midY);
    const rim = pixel(midX + 7, midY);
    const tickY = midY + 9;
    const row = context.getImageData(0, tickY, width, 1).data;
    const backgroundOffset = Math.floor(width / 8) * 4;
    const hasInk = (x: number) =>
      [0, 1, 2].some(
        (channel) => Math.abs(row[x * 4 + channel]! - row[backgroundOffset + channel]!) >= 16,
      );
    const tickColumns: number[] = [];
    // Only the track between the thumb centers can contain marks; the image edge can clip.
    for (let x = 6; x < width - 5; x += 1) {
      if (hasInk(x) && !hasInk(x - 1)) tickColumns.push(x);
    }
    return {
      width,
      left,
      right,
      thumb,
      rim,
      background: pixel(Math.floor(width / 4), midY - 4),
      tickColumns,
    };
  }, screenshot.toString('base64'));

  expect(paint.width).toBeGreaterThan(100);
  expect(paint.left, 'no value-dependent difference in the track').toBe(paint.right);
  expect(paint.left, 'the uniform track is visible').not.toBe(paint.background);
  expect(paint.thumb, 'the thumb contrasts with the track').not.toBe(paint.left);
  expect(paint.rim, 'the thumb rim contrasts with the track').not.toBe(paint.left);
  expect(paint.rim, 'the thumb rim contrasts with its center').not.toBe(paint.thumb);
  const expectedTickColumns = Array.from({ length: 5 }, (_, index) =>
    Math.round(8 + (index * (paint.width - 16)) / 4),
  );
  expect(paint.tickColumns, 'one visible mark per step with gaps').toHaveLength(5);
  expect(
    Math.max(...paint.tickColumns.map((x, index) => Math.abs(x - expectedTickColumns[index]!))),
    `painted tick columns ${paint.tickColumns.join(', ')} versus ${expectedTickColumns.join(', ')}`,
  ).toBeLessThanOrEqual(2);

  await slider.press('ArrowRight');
  await expectReplicas(page, '3', ' while read-only');
  await lock.uncheck();
  await slider.press('ArrowRight');
  await expectReplicas(page, '4', ' after unlocking and stepping');
  await expect(committed).toHaveText('4');

  await slider.locator('..').evaluate((element) => element.setAttribute('dir', 'rtl'));
  const box = (await slider.boundingBox())!;
  await page.mouse.click(box.x + box.width - 8, box.y + box.height / 2);
  await expectReplicas(page, '1', ' after clicking the right end in RTL');
  await page.getByRole('button', { name: 'Restore defaults', exact: true }).click();
  await expectReplicas(page, '3', ' after reset');
});

test('a range moved before hydration keeps its move when editable and its value when read-only', async ({
  page,
}) => {
  // Hold the scripts until both ranges have been moved on the server-rendered page.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (url) => url.pathname.endsWith('.ts') || url.pathname.endsWith('.js'),
    async (route) => {
      await held;
      await route.continue();
    },
  );
  // A held module script delays DOMContentLoaded, so wait for the rendered form instead.
  await page.goto('/forms.html', { waitUntil: 'commit' });
  await page.locator('input[name="replicas"]').waitFor({ state: 'attached' });
  await page.evaluate(() => {
    for (const [name, value] of Object.entries({ retention: '36', replicas: '5' })) {
      document.querySelector<HTMLInputElement>(`input[name="${name}"]`)!.value = value;
    }
  });
  release();
  await page.waitForFunction(
    () => (window as unknown as { hieloHydrated?: boolean }).hieloHydrated === true,
  );
  const form = controls(page);
  await expect(form.retention, 'editable range after hydration').toHaveValue('36');
  await expect(form.values, 'editable bound value after hydration').toHaveText(
    JSON.stringify({ ...INITIAL, retention: 36 }),
  );
  await expectReplicas(page, '3');
});

test('a strict content security policy reports nothing while the hydrated form works', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { hieloViolations: string[] }).hieloViolations = seen;
    document.addEventListener('securitypolicyviolation', (event) =>
      seen.push(`${event.violatedDirective} ${event.blockedURI}`),
    );
  });
  await openHydrated(page);
  const form = controls(page);
  await form.name.fill('logs-2026');
  await form.publicAccess.press('Space');
  await form.retention.press('ArrowRight');
  await form.create.click();
  // Only the hydrated client shows what was submitted.
  await expect(form.submitted).toHaveText(
    'name=logs-2026&notes=&region=eu-west&versioning=on&retention=36',
  );
  expect(
    await page.evaluate(() => (window as unknown as { hieloViolations: string[] }).hieloViolations),
  ).toEqual([]);
});

for (const [where, open] of [
  ['mounted on the client', openMounted],
  ['hydrated from the server', openHydrated],
] as const) {
  test(`reset restores every control and its bound value, ${where}`, async ({ page }) => {
    await open(page);
    const scope = where === 'mounted on the client' ? section(page) : page;
    const form = controls(scope);
    await expect(form.values).toHaveText(JSON.stringify(INITIAL));
    await form.name.fill('logs');
    await form.notes.fill('Audit');
    await form.region('US East (Virginia)').check();
    await form.versioning.uncheck();
    await form.locking.check();
    await form.publicAccess.uncheck();
    await form.retention.press('End');
    await expect(form.values).toHaveText(
      JSON.stringify({
        name: 'logs',
        notes: 'Audit',
        region: 'us-east',
        locking: true,
        publicAccess: false,
        retention: 365,
      }),
    );
    await form.reset.click();
    await expect(form.values).toHaveText(JSON.stringify(INITIAL));
    await expect(form.name).toHaveValue('');
    await expect(form.notes).toHaveValue('');
    await expect(form.region('Europe (Ireland)')).toBeChecked();
    // A Checkbox follows the reset too: the one that starts checked, and the bound one.
    await expect(form.versioning).toBeChecked();
    await expect(form.locking).not.toBeChecked();
    await expect(form.publicAccess).toBeChecked();
    await expect(form.retention).toHaveValue('29');
    await expect(form.output).toHaveText('29');

    const sort = scope.getByRole('radiogroup', { name: 'Sort order', exact: true });
    const size = sort.getByRole('radio', { name: 'Size', exact: true });
    await size.check();
    const clearSort = scope.getByRole('button', { name: 'Clear sort order', exact: true });
    await expect(clearSort).toHaveAttribute('aria-controls', (await sort.getAttribute('id'))!);
    const url = page.url();
    await clearSort.click();
    await expect(
      sort.locator('input[type="radio"]:checked'),
      'clearing sort restores the empty choice',
    ).toHaveCount(0);
    await expect(page).toHaveURL(url);
  });
}

test('an error is announced once per change and describes its control', async ({ page }) => {
  await openMounted(page);
  const form = controls(section(page));
  const station = section(page)
    .locator('form')
    .filter({
      has: page.getByRole('button', { name: 'Add station', exact: true }),
    });
  const region = station
    .locator('.hielo-form-field')
    .filter({ has: page.getByRole('textbox', { name: 'Station', exact: true }) })
    .locator('.hielo-field-message');
  const formRegion = station.locator(
    ':scope > .hielo-field-message[aria-live="polite"][aria-atomic="true"]',
  );
  const initialFormRegion = await formRegion.elementHandle();
  // The region is there, empty and live, before anything is wrong.
  await expect(region).toHaveAttribute('aria-live', 'polite');
  await expect(region).toHaveAttribute('aria-atomic', 'true');
  await expect(region).toHaveText('');
  await region.evaluate((node) => {
    const texts: string[] = [];
    (window as unknown as { hieloMessages: string[] }).hieloMessages = texts;
    new MutationObserver(() => texts.push(node.textContent?.trim() ?? '')).observe(node, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });
  const error = 'Use 3 to 63 lowercase letters, digits or hyphens';
  const formIcon = formRegion
    .getByText('Fix the highlighted field to add the station.', { exact: true })
    .getByRole('img', { name: 'Submission blocked', exact: true });
  const fieldIcon = region.getByRole('img', { name: 'Error', exact: true });
  const messages = () =>
    page.evaluate(() => (window as unknown as { hieloMessages: string[] }).hieloMessages);

  await form.create.click();
  await expect(formIcon, 'The form error image lost its authored name').toHaveCount(1);
  await expect(fieldIcon, 'The field error image lost its default name').toHaveCount(1);
  await expect(form.name).toHaveAccessibleDescription(new RegExp(`${error}$`));
  await expect(form.name).toHaveAttribute('aria-invalid', 'true');
  // The same error again leaves the region untouched; cleared and back, it changes twice more.
  await form.create.click();
  await form.name.fill('logs');
  await form.create.click();
  await expect(form.submitted).not.toHaveText('');
  await form.name.fill('');
  await form.create.click();
  await expect.poll(messages).toEqual([error, '', error]);
  expect(
    await formRegion.evaluate((node, initial) => node === initial, initialFormRegion),
    'The station replaced its existing form error region',
  ).toBe(true);
});

test('the whole form fills, validates and submits by keyboard', async ({ page }) => {
  await openMounted(page);
  const form = controls(section(page));
  await expect(section(page).getByRole('radiogroup', { name: 'Region', exact: true })).toHaveId(
    'station-region-choices',
  );
  await form.name.focus();
  await page.keyboard.type('Logs');
  await pressTab(page);
  await page.keyboard.type('Audit');
  await pressTab(page);
  await page.keyboard.press('ArrowDown');
  await expect(form.region('US East (Virginia)')).toBeChecked();
  await pressTab(page);
  await pressTab(page);
  await pressTab(page);
  await expect(form.publicAccess).toBeFocused();
  await page.keyboard.press('Space');
  await expect(form.publicAccess).not.toBeChecked();
  await pressTab(page);
  await page.keyboard.press('ArrowRight');
  await expect(form.output).toHaveText('36');
  await pressTab(page);
  await pressTab(page);
  await expect(form.create).toBeFocused();
  await page.keyboard.press('Enter');
  // The application's validation refuses the capital letter; fixed, the form submits.
  await expect(form.name).toHaveAttribute('aria-invalid', 'true');
  await form.name.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('logs');
  await page.keyboard.press('Enter');
  await expect(form.submitted).toHaveText(
    'name=logs&notes=Audit&region=us-east&versioning=on&retention=36',
  );
  await expect(form.name).not.toHaveAttribute('aria-invalid', 'true');
});
