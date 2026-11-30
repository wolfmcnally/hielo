import { expect, test, type Locator, type Page } from '@playwright/test';
import { clickFocusesButtons, expectFocus, focused, openPrimitives, pressTab } from './fixtures';

test.beforeEach(async ({ page }) => {
  await openPrimitives(page);
});

const toolbar = (page: Page, name: string) => page.getByRole('toolbar', { name, exact: true });
const toolbarsExample = (page: Page) => page.locator('#example-toolbars');
const hostLocale = (page: Page) =>
  page.getByRole('group', { name: 'Playground settings' }).getByRole('combobox', {
    name: 'Locale',
    exact: true,
  });
const shownTooltip = (scope: Page | Locator) => scope.locator('[role="tooltip"]:popover-open');
// The tooltip that describes `control`, shown or not: once one hides, the pointer may be over
// another control, whose own tooltip then shows.
const tooltipOf = async (page: Page, control: Locator) =>
  page.locator(`[id="${await control.getAttribute('aria-describedby')}"]`);

// The distance from `control` to the tooltip on the given side; negative when they overlap.
const gap = async (control: Locator, tip: Locator, side: 'above' | 'below' | 'left' | 'right') => {
  const a = (await control.boundingBox())!;
  const b = (await tip.boundingBox())!;
  return {
    above: a.y - (b.y + b.height),
    below: b.y - (a.y + a.height),
    left: a.x - (b.x + b.width),
    right: b.x - (a.x + a.width),
  }[side];
};

// Leaves room on both sides even when the direction of the anchor changes.
const indent = (element: Locator) =>
  element.evaluate((node: HTMLElement) => (node.style.marginLeft = '30vw'));
const setDirection = (element: Locator, direction: 'ltr' | 'rtl') =>
  element.evaluate((node: HTMLElement, value) => (node.dir = value), direction);
const languageOf = (element: Locator) => element.locator('xpath=ancestor-or-self::*[@lang][1]');

test.describe('Tooltip', () => {
  test('positions against a separate anchor while the trigger owns activation', async ({
    page,
  }) => {
    const anchor = page.getByText('Resource preview', { exact: true });
    const trigger = page.getByRole('button', { name: 'Preview help', exact: true });
    const tip = await tooltipOf(page, trigger);
    await page.mouse.move(0, 0);
    await anchor.hover();
    await expect(tip, 'hovering the positioning element leaves the tooltip hidden').toBeHidden();

    await page.mouse.move(0, 0);
    await trigger.focus();
    await expect
      .poll(
        async () => {
          const reference = await anchor.boundingBox();
          const surface = await tip.boundingBox();
          return reference && surface ? Math.abs(surface.x - reference.x) : Infinity;
        },
        { message: 'the tooltip aligns with the positioning element' },
      )
      .toBeLessThan(1);
  });

  test('shows on focus and on hover, Escape hides it, and it never takes focus', async ({
    page,
  }) => {
    const wrap = toolbar(page, 'Formatting').getByRole('button', { name: 'Wrap' });
    await wrap.focus();
    await expect(shownTooltip(page)).toHaveText('Wrap long lines');
    await expect(wrap).toHaveAccessibleDescription('Wrap long lines');
    // With no placement it opens above its control.
    await expect(shownTooltip(page)).toHaveAttribute('data-placement', 'top-start');
    expect(await gap(wrap, shownTooltip(page), 'above')).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Escape');
    await expect(shownTooltip(page)).toHaveCount(0);
    await expectFocus(page, 'button:Wrap');
    await page.mouse.move(0, 0);
    await wrap.blur();
    await wrap.hover();
    await expect(shownTooltip(page)).toHaveText('Wrap long lines');
    await page.mouse.move(0, 0);
    await expect(shownTooltip(page)).toHaveCount(0);
  });

  test('follows a live positioning anchor without reopening', async ({ page }) => {
    const example = toolbarsExample(page);
    const saved = example.getByText('Saved preview', { exact: true });
    const draft = example.getByText('Draft preview', { exact: true });
    const trigger = example.getByRole('button', { name: 'Next preview', exact: true });
    const wrapper = trigger.locator('xpath=..');
    const descriptionId = await trigger.getAttribute('aria-describedby');
    const tip = await tooltipOf(page, trigger);

    await trigger.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await trigger.focus();
    await expect(tip).toBeVisible();
    const savedBox = (await saved.boundingBox())!;
    const draftBox = (await draft.boundingBox())!;
    const wrapperBox = (await wrapper.boundingBox())!;
    expect(Math.abs(draftBox.x - savedBox.x)).toBeGreaterThan(40);
    expect(Math.abs(wrapperBox.y - savedBox.y)).toBeGreaterThan(20);
    expect(Math.abs(wrapperBox.y - draftBox.y)).toBeGreaterThan(20);

    const expectPosition = async (anchor: Locator, message: string) => {
      await expect
        .poll(
          async () => {
            const reference = await anchor.boundingBox();
            const surface = await tip.boundingBox();
            if (!reference || !surface) return Infinity;
            return Math.max(
              Math.abs(reference.x - surface.x),
              Math.abs(reference.y - (surface.y + surface.height) - 4),
            );
          },
          { message },
        )
        .toBeLessThan(1);
    };

    await expectPosition(saved, 'the tooltip starts above the saved preview');
    const triggerBefore = await trigger.elementHandle();
    const tipBefore = await tip.elementHandle();
    const toggles = await tip.evaluateHandle((node) => {
      const events: string[] = [];
      node.addEventListener('beforetoggle', (event) =>
        events.push((event as ToggleEvent).newState),
      );
      return events;
    });

    await page.keyboard.press('Enter');
    await expect(draft).toHaveAttribute('aria-current', 'true');
    await expectPosition(draft, 'the open tooltip moves above the draft preview');
    await page.keyboard.press('Enter');
    await expect(example.getByText('Overview', { exact: true })).toBeVisible();
    await expectPosition(wrapper, 'the open tooltip returns to the trigger wrapper');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('aria-describedby', descriptionId!);
    await expect(trigger).toHaveAccessibleDescription('Compares saved and draft previews');
    expect(await trigger.evaluate((node, before) => node === before, triggerBefore)).toBe(true);
    expect(await tip.evaluate((node, before) => node === before, tipBefore)).toBe(true);
    expect(await toggles.jsonValue()).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await page.keyboard.press('Enter');
    await expect(saved).toHaveAttribute('aria-current', 'true');
    await expect(trigger).toBeFocused();
    await expect(tip).toBeHidden();
    expect(await toggles.jsonValue()).toEqual(['closed']);
  });

  test('the styled Tooltip fits the viewport when its live anchor moves right', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 240 });
    const example = toolbarsExample(page);
    const trigger = example.getByRole('button', { name: 'Next preview', exact: true });
    const draft = example.getByText('Draft preview', { exact: true });
    const tip = await tooltipOf(page, trigger);

    await trigger.evaluate((button) => button.scrollIntoView({ block: 'center' }));
    await page.mouse.move(0, 0);
    await trigger.focus();
    await expect(tip).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(draft).toHaveAttribute('aria-current', 'true');
    await expect
      .poll(async () => {
        const placement = await tip.getAttribute('data-placement');
        const side = placement === 'top-start' ? 'above' : 'below';
        return Math.abs((await gap(draft, tip, side)) - 4);
      })
      .toBeLessThan(1);

    const viewport = await page.locator('html').evaluate((root) => ({
      width: root.clientWidth,
      height: root.clientHeight,
    }));
    const reference = (await draft.boundingBox())!;
    const surface = (await tip.boundingBox())!;
    expect(surface.x).toBeLessThan(reference.x);
    expect(surface.x).toBeGreaterThanOrEqual(7);
    expect(surface.y).toBeGreaterThanOrEqual(7);
    expect(surface.x + surface.width).toBeLessThanOrEqual(viewport.width - 7);
    expect(surface.y + surface.height).toBeLessThanOrEqual(viewport.height - 7);
  });

  test('the pointer can move onto the tooltip without it closing', async ({ page }) => {
    // The page clock stands still while the pointer crosses: under load the real time between
    // two moves can outlast the grace, which then rightly closes the tooltip.
    const now = Date.now();
    await page.clock.install({ time: now });
    await page.clock.pauseAt(now + 1000);
    const wrap = toolbar(page, 'Formatting').getByRole('button', { name: 'Wrap' });
    await wrap.hover();
    const tip = shownTooltip(page);
    await expect(tip).toBeVisible();
    // Through the gap between them, where neither holds the tooltip, then onto it.
    const control = (await wrap.boundingBox())!;
    const surface = (await tip.boundingBox())!;
    const x = control.x + control.width / 2;
    await page.mouse.move(x, (surface.y + surface.height + control.y) / 2);
    await page.mouse.move(x, surface.y + surface.height / 2);
    await expect(tip).toBeVisible();
    // Past the grace, the pointer on the tooltip is what holds it.
    await page.clock.runFor(300);
    await expect(tip).toBeVisible();
  });

  test('a click on a tooltip leaves focus on its control', async ({ page }) => {
    const wrap = toolbar(page, 'Formatting').getByRole('button', { name: 'Wrap' });
    const tip = await tooltipOf(page, wrap);
    await wrap.focus();
    await tip.click();
    await expectFocus(page, 'button:Wrap');
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await expectFocus(page, 'button:Wrap');
  });

  test('Escape on a control in a popover closes its tooltip first, then the panel', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Clipboard' }).click();
    const panel = page.getByRole('dialog', { name: 'Clipboard' });
    const paste = panel.getByRole('button', { name: 'Paste' });
    const tip = await tooltipOf(page, paste);
    await paste.focus();
    await expect(tip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await expect(panel).toBeVisible();
    await expectFocus(page, 'button:Paste');
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  });

  test('Escape that hides a tooltip calls its onescape', async ({ page }) => {
    const details = toolbarsExample(page).getByRole('button', { name: 'Details', exact: true });
    const tip = await tooltipOf(page, details);
    await page.mouse.move(0, 0);
    await details.focus();
    await expect(tip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tip).toBeHidden();
    await expectFocus(page, 'button:Details');
    await expect(page.getByTestId('toolbar-result')).toHaveText('Dismissed the details tooltip');
  });

  test('a standalone tooltip updates the description of the same trigger on locale change', async ({
    page,
  }) => {
    const example = toolbarsExample(page);
    const details = example.getByRole('button', { name: 'Details', exact: true });
    const anchor = details.locator('xpath=..');
    const descriptionId = await details.getAttribute('aria-describedby');
    const tip = await tooltipOf(page, details);
    const german = 'Öffnet die Detailansicht für die ausgewählte Ressource';
    const triggerBefore = await details.elementHandle();
    const tipBefore = await tip.elementHandle();
    await indent(anchor);
    await setDirection(anchor, 'rtl');
    await page.mouse.move(0, 0);
    await details.focus();
    await expect(tip).toBeVisible();
    await expect(tip).toHaveAttribute('data-placement', 'left-start');
    const initialWidth = (await tip.boundingBox())!.width;
    const leftGap = () => gap(anchor, tip, 'left');
    expect(Math.abs((await leftGap()) - 4)).toBeLessThan(1);
    await expect(details).toHaveAccessibleDescription('Opens the resource details');
    await expect(languageOf(tip)).toHaveAttribute('lang', 'en-US');

    await hostLocale(page).selectOption('de-DE');
    await expect(
      details,
      'the open tooltip supplies the localized description',
    ).toHaveAccessibleDescription(german);
    await expect(tip).toHaveText(german);
    await expect(tip).toBeVisible();
    await expect(tip).toHaveAttribute('data-placement', 'left-start');
    expect((await tip.boundingBox())!.width).toBeGreaterThan(initialWidth + 20);
    await expect
      .poll(leftGap, { message: 'the wider tooltip stays clear of its left-side anchor' })
      .toBeGreaterThan(3);
    expect(await leftGap()).toBeLessThan(5);
    await expect(languageOf(tip)).toHaveAttribute('lang', 'de-DE');
    await expect(details).toHaveAttribute('lang', 'en-US');
    await expect(details).toBeFocused();
    await expect(details).toHaveAttribute('aria-describedby', descriptionId!);
    expect(await details.evaluate((node, before) => node === before, triggerBefore)).toBe(true);
    expect(await tip.evaluate((node, before) => node === before, tipBefore)).toBe(true);
    await expect(
      example.getByRole('button', { name: 'Preview help', exact: true }),
    ).toHaveAccessibleDescription('Shows the resource before saving');
  });

  test('a placement opens on the preferred side and changes sides to stay in view', async ({
    page,
  }) => {
    const toggle = page.getByRole('button', { name: 'Disable sharing' });
    const tip = await tooltipOf(page, toggle);
    await page.mouse.move(0, 0);
    await toggle.focus();
    await expect(tip).toHaveAttribute('data-placement', 'bottom-start');
    expect(await gap(toggle, tip, 'below')).toBeGreaterThanOrEqual(0);
    // At the bottom edge of the viewport there is no room below, so it opens above.
    await toggle.blur();
    await expect(tip).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 240 });
    await toggle.evaluate((element) => element.scrollIntoView({ block: 'end' }));
    await toggle.focus();
    await expect(tip).toHaveAttribute('data-placement', 'top-start');
    expect(await gap(toggle, tip, 'above')).toBeGreaterThanOrEqual(0);
  });

  test('an inline placement follows the reading direction', async ({ page }) => {
    const details = toolbarsExample(page).getByRole('button', { name: 'Details', exact: true });
    const tip = await tooltipOf(page, details);
    // The tooltip's wrapper is what it is anchored to.
    const anchor = details.locator('xpath=..');
    await indent(anchor);
    await page.mouse.move(0, 0);
    await details.focus();
    await expect(tip).toHaveAttribute('data-placement', 'right-start');
    expect(await gap(details, tip, 'right')).toBeGreaterThanOrEqual(0);
    await details.blur();
    await expect(tip).toBeHidden();
    await setDirection(anchor, 'rtl');
    await details.focus();
    await expect(tip).toHaveAttribute('data-placement', 'left-start');
    expect(await gap(details, tip, 'left')).toBeGreaterThanOrEqual(0);
    // The right side has room too, so the left side is the reading direction's choice.
    const control = (await anchor.boundingBox())!;
    const width = (await tip.boundingBox())!.width;
    const viewport = page.viewportSize()!.width;
    expect(viewport - (control.x + control.width)).toBeGreaterThan(width + 12);
  });

  test('with no placement, a tooltip keeps the left edge of its control in RTL', async ({
    page,
  }) => {
    const formatting = toolbar(page, 'Formatting');
    const wrap = formatting.getByRole('button', { name: 'Wrap' });
    const tip = await tooltipOf(page, wrap);
    await indent(formatting);
    await setDirection(formatting, 'rtl');
    await page.mouse.move(0, 0);
    await wrap.focus();
    await expect(tip).toHaveAttribute('data-placement', 'top-start');
    const control = (await wrap.boundingBox())!;
    const surface = (await tip.boundingBox())!;
    // Wider than its control and not pushed in by the viewport edge.
    expect(surface.width).toBeGreaterThan(control.width + 8);
    expect(surface.x + surface.width).toBeLessThan(page.viewportSize()!.width - 8);
    expect(Math.abs(surface.x - control.x)).toBeLessThan(1);
  });

  test('a long tooltip in a small viewport is never a tab stop', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 160 });
    const share = toolbar(page, 'Formatting').getByRole('button', { name: 'Share' });
    await share.scrollIntoViewIfNeeded();
    await share.focus();
    await expect(shownTooltip(page)).toBeVisible();
    await pressTab(page);
    expect(await focused(page)).not.toMatch(/^tooltip:/);
    await share.focus();
    await pressTab(page, { shift: true });
    expect(await focused(page)).not.toMatch(/^tooltip:/);
  });
});

test.describe('ButtonGroup', () => {
  test('is one tab stop with arrows, Home and End between its buttons', async ({ page }) => {
    const group = toolbar(page, 'Resource actions');
    await expect(group.locator('button[tabindex="0"]')).toHaveCount(1);
    await group.getByRole('button', { name: 'Edit' }).focus();
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'button:Reload');
    await page.keyboard.press('End');
    await expectFocus(page, 'button:Remove');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'button:Edit');
    await page.keyboard.press('ArrowLeft');
    await expectFocus(page, 'button:Remove');
    await page.keyboard.press('Home');
    await expectFocus(page, 'button:Edit');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('toolbar-result')).toHaveText('Ran edit');
  });

  test('two clipboard items keep separate identities and share toolbar navigation', async ({
    page,
  }) => {
    const writes = await page.evaluateHandle(() => {
      const values: string[] = [];
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async (value: string) => void values.push(value) },
      });
      return values;
    });
    const group = toolbar(page, 'Record actions');
    const record = group.getByRole('button', { name: 'Copy record ID' });
    const reference = group.getByRole('button', { name: 'Copy reference' });
    const stop = group.locator('button[tabindex="0"]');

    await record.focus();
    await page.keyboard.press('Enter');
    await expect(
      group.locator('[data-item-id="copy-record"]').getByText('Copied', { exact: true }),
    ).toBeVisible();
    await expect(
      group.locator('[data-item-id="copy-reference"]').getByText('Copied', { exact: true }),
    ).toHaveCount(0);
    await expect(stop).toHaveCount(1);
    await expect(stop).toHaveAccessibleName('Copy record ID');
    await expect(record).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(group.getByRole('button', { name: 'Reload' })).toBeFocused();
    await page.keyboard.press('End');
    await expect(reference).toBeFocused();
    await page.keyboard.press('Space');
    await expect.poll(() => writes.jsonValue()).toEqual(['record-north-ridge', 'ref-north-ridge']);
    await expect(reference).toBeFocused();
    await expect(page.getByTestId('toolbar-result')).toBeEmpty();
  });

  test('a denied clipboard write offers the attempted value and leaves the button as tab stop', async ({
    page,
  }) => {
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('Clipboard denied')) },
      });
    });
    const group = toolbar(page, 'Record actions');
    const record = group.getByRole('button', { name: 'Copy record ID' });
    await record.focus();
    await page.keyboard.press('Enter');

    const field = group.getByRole('textbox', { name: 'Text to copy' });
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('record-north-ridge');
    await expect(field).toHaveAccessibleDescription(/Couldn't copy/);
    expect(
      await field.evaluate((node: HTMLTextAreaElement) =>
        node.value.slice(node.selectionStart, node.selectionEnd),
      ),
    ).toBe('record-north-ridge');
    await expect(group.locator('button[tabindex="0"]')).toHaveCount(1);
    await expect(record).toHaveAttribute('tabindex', '0');
    await page.keyboard.press('Shift+Tab');
    await expect(record).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(group.getByRole('button', { name: 'Reload' })).toBeFocused();
  });

  test('labeled ButtonGroup subgroups keep action names and focus when membership changes', async ({
    page,
  }) => {
    const group = toolbar(page, 'Log actions');
    const display = group.getByRole('group', { name: 'Display options', exact: true });
    const active = group.getByRole('group', { name: 'Active modes', exact: true });
    const reload = group.getByRole('button', { name: 'Reload', exact: true });
    const settings = display.getByRole('button', { name: 'Settings', exact: true });
    const availableFollow = display.getByRole('button', { name: 'Follow log', exact: true });
    const activeFollow = active.getByRole('button', { name: 'Follow log', exact: true });
    const stop = group.locator('button[tabindex="0"]');

    await expect(display.getByText('Display options', { exact: true })).toBeVisible();
    await expect(active).toHaveCount(0);
    await expect(reload).toHaveAttribute('tabindex', '0');
    await expect(stop).toHaveCount(1);
    await reload.focus();
    await page.keyboard.press('ArrowRight');
    await expect(settings).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(availableFollow).toBeFocused();
    await expect(availableFollow).toHaveAttribute('aria-pressed', 'false');

    await page.keyboard.press('Enter');
    await expect(availableFollow).toHaveCount(0);
    await expect(active.getByText('Active modes', { exact: true })).toBeVisible();
    await expect(activeFollow).toHaveAttribute('data-item-id', 'follow');
    await expect(activeFollow).toHaveAttribute('aria-pressed', 'true');
    await expect(activeFollow).toBeFocused();
    await expect(stop).toHaveCount(1);
    await expect(stop).toHaveAccessibleName('Follow log');

    await page.keyboard.press('ArrowLeft');
    await expect(settings).toBeFocused();
    await page.keyboard.press('End');
    await expect(activeFollow).toBeFocused();
    await page.keyboard.press('Space');
    await expect(active).toHaveCount(0);
    await expect(availableFollow).toHaveAttribute('data-item-id', 'follow');
    await expect(availableFollow).toHaveAttribute('aria-pressed', 'false');
    await expect(availableFollow).toBeFocused();
    await expect(stop).toHaveCount(1);
    await page.keyboard.press('Home');
    await expect(reload).toBeFocused();
  });

  test('a file-picker action opens the native chooser and keeps the toolbar focus', async ({
    page,
  }) => {
    let chooserCount = 0;
    page.on('filechooser', () => {
      chooserCount += 1;
    });

    const group = toolbar(page, 'File actions');
    const reload = group.getByRole('button', { name: 'Reload', exact: true });
    const pick = group.getByRole('button', { name: 'Choose files', exact: true });
    const input = group.locator('input[type="file"]');
    const result = page.getByTestId('toolbar-files');
    const files = ['notes.txt', 'other.txt'].map((name) => ({
      name,
      mimeType: 'text/plain',
      buffer: Buffer.from(name),
    }));

    await expect(input).toBeHidden();
    await expect(input).toHaveAttribute('accept', '.txt');
    await expect(group.locator('button[tabindex="0"]')).toHaveCount(1);
    await pick.scrollIntoViewIfNeeded();
    await reload.focus();
    await page.keyboard.press('ArrowRight');
    await expect(pick).toBeFocused();

    const [keyboardChooser] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 6000 }),
      page.keyboard.press('Enter'),
    ]);
    expect(keyboardChooser.isMultiple()).toBe(true);
    await keyboardChooser.setFiles(files);
    await expect(result).toHaveText('notes.txt, other.txt');
    await expect(result).toHaveAttribute('data-picks', '1');
    await expect(pick).toBeFocused();
    await expect(pick).toHaveAttribute('tabindex', '0');

    await page.keyboard.press('ArrowLeft');
    await expect(reload).toBeFocused();
    const [pointerChooser] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 6000 }),
      pick.click(),
    ]);
    await pointerChooser.setFiles(files);
    await expect(result).toHaveAttribute('data-picks', '2');
    await expect(pick).toBeFocused();

    await Promise.all([
      page.waitForEvent('filechooser', { timeout: 6000 }),
      page.keyboard.press('Space'),
    ]);
    // The runner intercepts the chooser; the user demo covers closing the OS dialog itself.
    await input.dispatchEvent('cancel', { bubbles: true });
    await expect(result).toHaveText('notes.txt, other.txt');
    await expect(result).toHaveAttribute('data-picks', '2');
    await expect(pick).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(reload).toBeFocused();
    expect(chooserCount).toBe(3);
  });

  test('a dropdown keeps its place in the toolbar when it opens and closes', async ({ page }) => {
    const group = toolbar(page, 'Resource actions');
    const trigger = group.getByRole('button', { name: 'Insert', exact: true });
    const menu = group.getByRole('menu', { name: 'Insert', exact: true });
    const stop = group.locator('button[tabindex="0"]');

    await group.getByRole('button', { name: 'Reload' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Table');
    await expect(stop).toHaveAccessibleName('Insert');
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Image');
    await page.keyboard.press('Home');
    await expectFocus(page, 'menuitem:Table');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'button:Settings');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter');
    await expectFocus(page, 'menuitem:Table');
    await page.keyboard.press('End');
    await expectFocus(page, 'menuitem:Image');
    await page.keyboard.press('Enter');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.getByTestId('toolbar-result')).toHaveText('Ran image');

    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Table');
    await pressTab(page, { shift: true });
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Table');
    await pressTab(page);
    await expect(menu).toBeHidden();
    await expectFocus(page, 'button:Wrap');
    await pressTab(page, { shift: true });
    await expect(trigger).toBeFocused();
  });

  test('a dropdown escapes a clipped toolbar and returns focus near the viewport edge', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 400 });
    const clip = page.getByTestId('toolbar-viewport-clip');
    const group = clip.getByRole('toolbar', { name: 'Region', exact: true });
    const trigger = group.getByRole('button', { name: 'Region', exact: true });
    const menu = group.getByRole('menu', { name: 'Region', exact: true });
    const last = menu.getByRole('menuitem', { name: 'Region 16', exact: true });

    await clip.evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await group.getByRole('button', { name: 'Reload', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: 'Region 1', exact: true })).toBeFocused();

    // Check both geometry and hit-testing: a clipped descendant can still have a large rect.
    await expect
      .poll(() =>
        menu.evaluate((element) => {
          const panel = element.getBoundingClientRect();
          const parent = element.closest('[data-testid="toolbar-viewport-clip"]')!;
          const clip = parent.getBoundingClientRect();
          const viewport = document.documentElement;
          const x = Math.min(clip.left - 4, panel.right - 4);
          const y = panel.top + panel.height / 2;
          return (
            panel.left >= 0 &&
            panel.top >= 0 &&
            panel.right <= viewport.clientWidth + 1 &&
            panel.bottom <= viewport.clientHeight + 1 &&
            x >= panel.left + 4 &&
            element.contains(document.elementFromPoint(x, y)) &&
            element.scrollHeight > element.clientHeight
          );
        }),
      )
      .toBe(true);

    await page.keyboard.press('End');
    await expect(last).toBeFocused();
    await expect.poll(() => menu.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(group.locator('button[tabindex="0"]')).toHaveAccessibleName('Region');

    await page.keyboard.press('ArrowUp');
    await expect(last).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.getByTestId('toolbar-result')).toHaveText('Ran region-16');
  });

  test('a shortcut hint describes its button', async ({ page }) => {
    const reload = toolbar(page, 'Resource actions').getByRole('button', { name: 'Reload' });
    await expect(reload).toHaveAccessibleDescription('Reload Ctrl+R');
    await reload.focus();
    await expect(shownTooltip(page).locator('kbd')).toHaveText('Ctrl+R');
  });

  test('a disabled action is focusable, does not run and shows its reason once', async ({
    page,
  }) => {
    const remove = toolbar(page, 'Resource actions').getByRole('button', { name: 'Remove' });
    await expect(remove).toHaveAttribute('aria-disabled', 'true');
    await remove.focus();
    await expect(shownTooltip(page)).toHaveCount(1);
    await expect(shownTooltip(page)).toContainText('The resource is locked');
    await expect(page.locator(':popover-open')).toHaveCount(1);
    await page.keyboard.press('Enter');
    // Playwright waits for an aria-disabled button to be enabled; force the click past that.
    await remove.click({ force: true });
    await expect(page.getByTestId('toolbar-result')).toHaveText('');
  });

  test('a toggle requests each next state once and displays the state its caller supplies', async ({
    page,
  }) => {
    const follow = toolbar(page, 'Resource actions').locator('button[data-item-id="follow"]');
    const result = page.getByTestId('toolbar-result');
    const ignore = page.getByRole('button', { name: 'Ignore follow requests', exact: true });

    await expect(follow).toHaveAccessibleName('Follow log');
    await expect(follow).toHaveAccessibleDescription('Follow log Ctrl+L');
    await expect(follow).toHaveAttribute('aria-pressed', 'false');
    await ignore.click();
    await follow.click();
    await expect(result).toHaveAttribute('data-follow-requests', '1');
    await expect(result).toHaveAttribute('data-follow-request-id', 'follow');
    await expect(result).toHaveText('Requested following');
    await expect(follow, 'rejected request keeps the caller’s pressed state').toHaveAttribute(
      'aria-pressed',
      'false',
    );

    await ignore.click();
    await follow.focus();
    await page.keyboard.press('Enter');
    await expect(result).toHaveAttribute('data-follow-requests', '2');
    await expect(result).toHaveAttribute('data-follow-request-id', 'follow');
    await expect(result).toHaveText('Requested following');
    await expect(follow).toHaveAttribute('aria-pressed', 'true');
    await expect(follow).toHaveAccessibleName('Follow log');

    await page.keyboard.press('Space');
    await expect(result).toHaveAttribute('data-follow-requests', '3');
    await expect(result).toHaveAttribute('data-follow-request-id', 'follow');
    await expect(result).toHaveText('Requested to stop following');
    await expect(follow).toHaveAttribute('aria-pressed', 'false');

    await page.keyboard.press('Enter');
    await expect(follow).toHaveAttribute('aria-pressed', 'true');
    await expect(result).toHaveAttribute('data-follow-requests', '4');
    await page.getByRole('button', { name: 'Stop following', exact: true }).click();
    await expect(follow).toHaveAttribute('aria-pressed', 'false');
    await expect(result).toHaveAttribute('data-follow-requests', '4');
  });

  test('a locked toggle keeps its pressed state, reason and roving focus', async ({ page }) => {
    const group = toolbar(page, 'Resource actions');
    const follow = group.locator('button[data-item-id="follow"]');
    const settings = group.getByRole('button', { name: 'Settings', exact: true });
    const result = page.getByTestId('toolbar-result');

    await follow.click();
    await expect(follow).toHaveAttribute('aria-pressed', 'true');
    await expect(result).toHaveAttribute('data-follow-requests', '1');
    await page.getByRole('button', { name: 'Lock following', exact: true }).click();
    await expect(follow).toHaveAttribute('aria-disabled', 'true');
    await expect(follow).not.toHaveAttribute('disabled', /.*/);

    await page.mouse.move(0, 0);
    await settings.focus();
    expect(await follow.evaluate((button) => button.tabIndex)).toBe(-1);
    await page.keyboard.press('ArrowRight');
    await expect(follow).toBeFocused();
    expect(await follow.evaluate((button) => button.tabIndex)).toBe(0);
    expect(await settings.evaluate((button) => button.tabIndex)).toBe(-1);
    const tip = await tooltipOf(page, follow);
    await expect(follow).toHaveAccessibleDescription('Follow log Following is locked');
    await expect(tip).toBeVisible();
    await expect(tip).toContainText('Following is locked');

    for (const key of ['Space', 'Enter']) {
      await page.keyboard.press(key);
      await expect(result).toHaveAttribute('data-follow-requests', '1');
      await expect(follow).toHaveAttribute('aria-pressed', 'true');
    }
    await follow.evaluate((button) => {
      button.addEventListener('click', () => button.setAttribute('data-pointer-click', ''), {
        capture: true,
        once: true,
      });
    });
    await follow.click({ force: true });
    await expect(follow).toHaveAttribute('data-pointer-click', '');
    await expect(result).toHaveAttribute('data-follow-requests', '1');
    await expect(result).toHaveText('Requested following');
    await expect(follow).toHaveAttribute('aria-pressed', 'true');

    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'button:Remove');
  });
});

test.describe('NavigableGroup', () => {
  test('both axes track a responsive grid, disabled controls and inherited RTL', async ({
    page,
  }) => {
    const group = toolbar(page, 'Document actions');
    const layout = page.getByTestId('toolbar-grid-layout');
    const direction = page.getByTestId('toolbar-direction');
    const button = (name: string) => group.getByRole('button', { name, exact: true });
    const open = button('Open');
    const close = button('Close');
    const save = button('Save');
    const remove = button('Delete');
    const share = button('Share');
    const print = button('Print');
    const exportButton = button('Export');
    const rect = async (locator: Locator) => {
      const box = await locator.boundingBox();
      expect(box, 'the toolbar and every control must have a rendered rectangle').not.toBeNull();
      return box!;
    };
    const size = (value: string) =>
      layout.evaluate((element, width) => element.style.setProperty('inline-size', width), value);
    const containControls = async () => {
      const toolbarBox = await rect(group);
      for (const control of await group.getByRole('button').all()) {
        const box = await rect(control);
        expect(box.x).toBeGreaterThanOrEqual(toolbarBox.x - 1);
        expect(box.x + box.width).toBeLessThanOrEqual(toolbarBox.x + toolbarBox.width + 1);
      }
    };
    const move = async (key: string, target: Locator) => {
      await page.keyboard.press(key);
      await expect(target, `${key} should focus ${await target.textContent()}`).toBeFocused();
    };

    await page.getByRole('button', { name: 'Lay out left to right', exact: true }).click();
    await expect(direction).toHaveAttribute('dir', 'ltr');
    await size('23rem');
    const openWide = await rect(open);
    const saveWide = await rect(save);
    const closeWide = await rect(close);
    const deleteWide = await rect(remove);
    const exportWide = await rect(exportButton);
    expect(Math.abs(openWide.y - saveWide.y)).toBeLessThan(1);
    expect(Math.abs(openWide.y - closeWide.y)).toBeLessThan(1);
    expect(openWide.x).toBeLessThan(closeWide.x);
    expect(closeWide.x).toBeLessThan(saveWide.x);
    expect(deleteWide.y).toBeGreaterThan(openWide.y);
    expect(exportWide.y).toBeGreaterThan(deleteWide.y);
    expect(Math.abs(openWide.x - exportWide.x)).toBeLessThan(1);
    await containControls();

    await expect(close).toHaveAttribute('disabled', '');
    await expect(remove).toHaveAttribute('disabled', '');
    await expect(share).toHaveAttribute('aria-disabled', 'true');
    await expect(share).toHaveAccessibleDescription('Sharing is locked');

    await open.focus();
    await move('ArrowRight', save);
    await move('ArrowLeft', open);
    await move('ArrowDown', exportButton);
    await move('ArrowUp', open);
    await move('ArrowLeft', open);
    await move('ArrowRight', save);
    await move('ArrowDown', print);
    await move('ArrowLeft', share);
    await expect(group.locator('[tabindex="0"]:not(:disabled)')).toHaveCount(1);
    await expect(share).toHaveAttribute('tabindex', '0');

    const toRtl = page.getByRole('button', { name: 'Lay out right to left', exact: true });
    await pressTab(page);
    await expect(toRtl).toBeFocused();
    await pressTab(page, { shift: true });
    await expect(share).toBeFocused();

    await toRtl.click();
    await expect(direction).toHaveAttribute('dir', 'rtl');
    expect((await rect(open)).x).toBeGreaterThan((await rect(save)).x);
    await open.focus();
    await move('ArrowLeft', save);
    await move('ArrowRight', open);
    await move('ArrowLeft', save);
    await move('ArrowDown', print);

    await save.focus();
    await size('16rem');
    await expect(save).toBeFocused();
    const saveNarrow = await rect(save);
    const shareNarrow = await rect(share);
    expect(saveNarrow.y).toBeGreaterThan((await rect(open)).y);
    expect(Math.abs(saveNarrow.y - (await rect(remove)).y)).toBeLessThan(1);
    expect(shareNarrow.y).toBeGreaterThan(saveNarrow.y);
    expect(Math.abs(saveNarrow.x - shareNarrow.x)).toBeLessThan(1);
    await containControls();
    await move('ArrowDown', share);
    await move('ArrowUp', save);
    await move('End', exportButton);
    await move('Home', open);
    await expect(group).not.toHaveAttribute('aria-orientation');
    await expect(group.locator('[tabindex="0"]:not(:disabled)')).toHaveCount(1);
  });

  test('recreated keys and surviving neighbors recover toolbar focus without stealing it', async ({
    page,
  }) => {
    const group = toolbar(page, 'Citation');
    const cite = group.getByRole('button', { name: 'Cite', exact: true });
    const footnote = group.getByRole('button', { name: 'Footnote', exact: true });
    const quote = group.getByRole('button', { name: 'Quote', exact: true });
    await cite.focus();
    await cite.evaluate((node) => {
      const copy = node.cloneNode(true) as HTMLElement;
      copy.dataset.recreated = '';
      node.replaceWith(copy);
    });
    await expect(cite).toHaveAttribute('data-recreated', '');
    await expect(cite).toBeFocused();
    await expect(group.locator('button[tabindex="0"]')).toHaveCount(1);
    await cite.evaluate((node) => node.remove());
    await expect(footnote).toBeFocused();
    const outside = page.getByRole('button', { name: 'Lay out left to right', exact: true });
    await outside.focus();
    await footnote.evaluate((node) => node.remove());
    await expect(quote).toHaveAttribute('tabindex', '0');
    await expect(outside).toBeFocused();
  });
  test('a custom toolbar is one tab stop and keeps its menu button working', async ({ page }) => {
    const group = toolbar(page, 'Formatting');
    await group.getByRole('button', { name: 'Wrap' }).focus();
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'button:Insert');
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Table');
    // The open menu's items are not the toolbar's: arrows stay in the menu.
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Image');
    await page.keyboard.press('Escape');
    await expectFocus(page, 'button:Insert');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'button:Share');
    await pressTab(page);
    await expectFocus(page, 'button:Disable sharing');
    await pressTab(page, { shift: true });
    await expectFocus(page, 'button:Share');
  });

  test('disabling the current stop in place leaves another stop', async ({ page }) => {
    const group = toolbar(page, 'Formatting');
    await group.getByRole('button', { name: 'Share' }).focus();
    await page.getByRole('button', { name: 'Disable sharing' }).click();
    await expect(group.getByRole('button', { name: 'Share' })).toBeDisabled();
    await page.getByRole('button', { name: 'Enable sharing' }).focus();
    await pressTab(page, { shift: true });
    await expectFocus(page, 'button:Wrap');
  });

  test('a hidden control is not a stop, even hidden in place while it is one', async ({ page }) => {
    const group = toolbar(page, 'Resource actions');
    const edit = group.getByRole('button', { name: 'Edit' });
    await expect(edit).toHaveAttribute('tabindex', '0');
    await edit.evaluate((button) => button.setAttribute('hidden', ''));
    await expect(group.locator('button[tabindex="0"]:not([hidden])')).toHaveAttribute(
      'data-item-id',
      'reload',
    );
  });

  test('a horizontal toolbar laid out right to left mirrors its arrow keys', async ({ page }) => {
    // The page stays left to right; only the toolbar's ancestor is right to left. Each check
    // names its own failure, so a failure shows which key went wrong.
    const group = toolbar(page, 'Citation');
    const scope = page.getByTestId('toolbar-direction');
    const focusIs = (expected: string, message: string) =>
      expect.poll(() => focused(page), { message }).toBe(expected);
    await expect(scope).toHaveAttribute('dir', 'rtl');
    await group.getByRole('button', { name: 'Quote', exact: true }).focus();
    await page.keyboard.press('ArrowLeft');
    await focusIs('button:Cite', 'right to left, Left Arrow did not move to the next control');
    await page.keyboard.press('Home');
    await focusIs('button:Quote', 'right to left, Home did not move to the first control');
    await page.keyboard.press('ArrowRight');
    await focusIs('button:Footnote', 'right to left, Right Arrow did not wrap to the last control');
    // The direction is read on each press, not when the group was created.
    await page.getByRole('button', { name: 'Lay out left to right', exact: true }).click();
    await expect(scope).toHaveAttribute('dir', 'ltr');
    await group.getByRole('button', { name: 'Footnote', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await focusIs('button:Quote', 'back to left to right, Right Arrow stayed mirrored');
  });

  test('a toolbar inside a popover panel works', async ({ page }) => {
    await page.getByRole('button', { name: 'Clipboard' }).click();
    const group = page.getByRole('dialog', { name: 'Clipboard' }).getByRole('toolbar');
    await expect(group.locator('[tabindex="0"]')).toHaveCount(1);
    await group.getByRole('button', { name: 'Copy' }).focus();
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'button:Paste');
  });
});

test.describe('ToggleButton', () => {
  test('click and Space flip aria-pressed and the bound value', async ({ page }) => {
    const wrap = toolbar(page, 'Formatting').getByRole('button', { name: 'Wrap' });
    await expect(wrap).toHaveAttribute('aria-pressed', 'false');
    await wrap.click();
    await expect(wrap).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('toolbar-wrap')).toHaveText('true');
    await wrap.focus();
    await page.keyboard.press('Space');
    await expect(wrap).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('toolbar-wrap')).toHaveText('false');
  });

  test('an aria-disabled toggle neither flips nor submits its form', async ({ page }) => {
    const bold = page.getByRole('button', { name: 'Bold' });
    await bold.click({ force: true });
    await bold.focus();
    await page.keyboard.press('Enter');
    await expect(bold).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('toolbar-bold')).toHaveText('false');
    await expect(page.getByTestId('toolbar-submits')).toHaveText('0');
  });
});

test.describe('SegmentedControl', () => {
  const example = (page: Page) => page.locator('#example-segmented');
  const view = (page: Page) =>
    example(page).getByRole('radiogroup', { name: 'View:', exact: true });

  test('Tab lands on the selected segment; arrows of both axes move and select', async ({
    page,
  }) => {
    const caption = example(page).getByText('View:', { exact: true });
    await expect(caption).toBeVisible();
    const captionId = await caption.getAttribute('id');
    expect(captionId, 'the visible View caption has an ID').toBeTruthy();
    await expect(view(page), 'the radiogroup is named by the visible View caption').toHaveAttribute(
      'aria-labelledby',
      captionId!,
    );
    await expect(view(page)).not.toHaveAttribute('aria-label');

    await page.getByRole('button', { name: 'Show chart' }).focus();
    await pressTab(page, { shift: true });
    await expectFocus(page, 'radio:List');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'radio:Grid');
    await page.keyboard.press('ArrowDown');
    // Map is disabled and passed over.
    await expectFocus(page, 'radio:Chart');
    await expect(page.getByTestId('segmented-view')).toHaveText('chart');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'radio:List');
    await page.keyboard.press('ArrowUp');
    await expectFocus(page, 'radio:Chart');
    await page.keyboard.press('ArrowLeft');
    await expectFocus(page, 'radio:Grid');
    await expect(view(page).getByRole('radio', { name: 'Grid' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(view(page).locator('[tabindex="0"]')).toHaveCount(1);
  });

  test('without a selection Tab lands on the first segment and selects nothing', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Show chart' }).focus();
    await pressTab(page);
    await expectFocus(page, 'radio:Small');
    await expect(page.getByTestId('segmented-size')).toHaveText('none');
    await page.keyboard.press('Space');
    await expect(page.getByTestId('segmented-size')).toHaveText('small');
  });

  test('an outside change of the selection moves the tab stop; a click selects', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Show chart' }).click();
    const chart = view(page).getByRole('radio', { name: 'Chart' });
    await expect(chart).toHaveAttribute('aria-checked', 'true');
    await expect(view(page).locator('[tabindex="0"]')).toHaveText('Chart');
    await view(page).getByRole('radio', { name: 'Grid' }).click();
    await expect(page.getByTestId('segmented-view')).toHaveText('grid');
  });
});

test.describe('SegmentedControl icon segments', () => {
  test('icon-only segments are named by their labels and arrows select them as text ones', async ({
    page,
  }) => {
    const group = page.getByRole('radiogroup', { name: 'Text alignment', exact: true });
    const segment = (name: string) => group.getByRole('radio', { name, exact: true });
    await expect(segment('Align start'), 'icon-only segment named').toHaveAttribute(
      'aria-checked',
      'true',
    );
    await segment('Align start').focus();
    await page.keyboard.press('ArrowRight');
    await expect(segment('Align center'), 'arrow reaches an icon-only segment').toBeFocused();
    await expect(segment('Align center')).toHaveAttribute('aria-checked', 'true');
    await expect(segment('Align start')).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    const justify = segment('Justify');
    await expect(justify, 'the icon stays out of a text segment name').toBeFocused();
    await expect(justify).toHaveAccessibleName('Justify');
    await expect(page.getByTestId('segmented-align')).toHaveText('justify');
    await expect(group.locator('[tabindex="0"]')).toHaveCount(1);
    await segment('Align end').click();
    await expect(page.getByTestId('segmented-align')).toHaveText('end');
  });
});

test.describe('TruncatedText', () => {
  const longFilename =
    'observations/2026/northern-ridge/frost/daily-temperature-and-frost-readings.csv';
  test('cut-short text is a tab stop with the full text in a tooltip; fitting text is not', async ({
    page,
  }) => {
    const long = page.getByTestId('truncated-long');
    await expect(long.locator('.hielo-truncated-text')).toHaveAttribute('tabindex', '0');
    await long.locator('.hielo-truncated-text').focus();
    await expect(shownTooltip(long)).toHaveText(longFilename);
    const changing = page.getByTestId('truncated-changing');
    await expect(changing.locator('.hielo-truncated-text')).not.toHaveAttribute('tabindex', /.*/);
    await changing.locator('.hielo-truncated-text').hover();
    await expect(shownTooltip(changing)).toHaveCount(0);
    // Widened in place, the long text fits and stops being a tab stop.
    await long.evaluate((box) => (box.style.width = '60rem'));
    await expect(long.locator('.hielo-truncated-text')).not.toHaveAttribute('tabindex', /.*/);
  });

  test('separate help follows overflow and the inline button renders once', async ({ page }) => {
    const box = page.getByTestId('truncated-changing');
    const line = box.locator('.hielo-truncated-text');
    const change = box.getByRole('button', { name: 'Change the file name' });
    const tip = shownTooltip(box);
    const help = 'Temperature readings along the northern ridge';

    await expect(box.locator('button')).toHaveCount(1);
    await expect(line).toContainText('notes.txt');
    const width = await line.evaluate((node) => node.clientWidth);
    await change.focus();
    await expect(tip).toHaveCount(0);
    await page.keyboard.press('Space');

    await expect(line).toContainText(longFilename);
    await expect(line).toHaveAttribute('tabindex', '0');
    expect(await line.evaluate((node) => node.clientWidth)).toBe(width);
    expect(await line.evaluate((node) => node.scrollWidth)).toBeGreaterThan(width);
    await line.focus();
    await expect(tip).toHaveText(help);
    await expect(line).toHaveAccessibleDescription(help);
    await expect(box.locator('button')).toHaveCount(1);

    await pressTab(page);
    await expect(change).toBeFocused();
    await page.keyboard.press('Space');
    await expect(line).toContainText('notes.txt');
    await expect(change).toBeFocused();
    await expect(line).not.toHaveAttribute('tabindex', /.*/);
    await expect(line).not.toHaveAttribute('aria-describedby', /.*/);
    await expect(tip).toHaveCount(0);
  });

  test('a report title follows its locale, with overflow and the repeated tooltip following the text', async ({
    page,
  }) => {
    const report = page.getByTestId('truncated-report');
    const title = report.locator('.hielo-truncated-text');
    const override = report.getByLabel('Report title locale');
    const locale = hostLocale(page);
    const filename = page.getByTestId('truncated-long').locator('.hielo-truncated-text');
    const english = 'Temperature readings along the northern ridge';
    await expect(title).toHaveText(english);
    await expect(languageOf(title)).toHaveAttribute('lang', 'en-US');
    const titleBefore = await title.elementHandle();
    await expect(title).toHaveAttribute('tabindex', '0');
    await page.mouse.move(0, 0);
    await title.focus();
    await expect(shownTooltip(report)).toHaveText(english);
    await expect(title).not.toHaveAttribute('aria-describedby', /./);

    await locale.selectOption('de-DE');
    await expect(title, 'the report title uses the requested locale').toHaveText('Temperaturwerte');
    await expect(languageOf(title)).toHaveAttribute('lang', 'de-DE');
    await expect(title).not.toHaveAttribute('tabindex', /.*/);
    await expect(shownTooltip(report)).toHaveCount(0);

    await override.selectOption('fr-FR');
    await expect(title).toHaveText(english);
    await expect(languageOf(title)).toHaveAttribute('lang', 'en-US');
    await expect(title).toHaveAttribute('tabindex', '0');
    await title.focus();
    await expect(shownTooltip(report)).toHaveText(english);
    await expect(languageOf(shownTooltip(report))).toHaveAttribute('lang', 'en-US');
    // Switching the host again leaves the fixed nested scope in place.
    await locale.selectOption('en-US');
    await locale.selectOption('de-DE');
    await expect(title).toHaveText(english);
    await override.selectOption({ label: 'Current locale' });
    await expect(title).toHaveText('Temperaturwerte');
    await expect(languageOf(title)).toHaveAttribute('lang', 'de-DE');
    expect(await title.evaluate((node, before) => node === before, titleBefore)).toBe(true);
    await expect(filename).toHaveText(longFilename);
  });

  test('authored content is cut short like text, and the tooltip repeats its markup', async ({
    page,
  }) => {
    const authored = page.getByTestId('truncated-authored');
    const span = authored.locator('.hielo-truncated-text');
    const change = page.getByRole('button', { name: 'Change the owner', exact: true });
    const widths = () =>
      span.evaluate((element) => ({ scroll: element.scrollWidth, client: element.clientWidth }));
    await expect(span, 'the authored content is the text').toHaveText('Owner: Ana');
    await expect(span, 'it is cut short with an ellipsis').toHaveCSS('text-overflow', 'ellipsis');
    const short = await widths();
    expect(short.scroll, 'the short content fits').toBeLessThanOrEqual(short.client);
    await expect(span, 'fitting authored content is not a tab stop').not.toHaveAttribute(
      'tabindex',
      /.*/,
    );
    await span.hover();
    await expect(shownTooltip(authored), 'fitting authored content shows no tooltip').toHaveCount(
      0,
    );
    // A change inside the content, at the same width, remeasures it.
    await change.click();
    await expect(span, 'the content change makes it a tab stop').toHaveAttribute('tabindex', '0');
    await expect(span).toHaveText('Owner: Platform reliability engineering');
    const long = await widths();
    expect(long.client, 'the width is unchanged').toBe(short.client);
    expect(long.scroll, 'the long content overflows').toBeGreaterThan(long.client);
    await page.mouse.move(0, 0);
    await span.focus();
    await expect(
      shownTooltip(authored).locator('strong'),
      'the tooltip shows the authored content',
    ).toHaveText('Platform reliability engineering');
  });
});

test.describe('Menubar', () => {
  const bar = (page: Page) => page.getByRole('menubar', { name: 'Editor' });

  test('is one tab stop; Left and Right move along it; Down opens on the first item', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Before the menubar' }).focus();
    await pressTab(page);
    await expectFocus(page, 'menuitem:File');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'menuitem:Edit');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expectFocus(page, 'menuitem:View');
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Zoom');
    await expect(bar(page).getByRole('menuitem', { name: 'View' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  test('Left and Right in an open menu open the adjacent one, one at a time', async ({ page }) => {
    await bar(page).getByRole('menuitem', { name: 'Edit' }).focus();
    await page.keyboard.press('ArrowDown');
    await expectFocus(page, 'menuitem:Undo');
    await page.keyboard.press('ArrowRight');
    await expectFocus(page, 'menuitem:Zoom');
    await expect(bar(page).locator('[aria-expanded="true"]')).toHaveCount(1);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expectFocus(page, 'menuitem:New');
    await expect(bar(page).locator('[aria-expanded="true"]')).toHaveText('File');
    await page.keyboard.press('Escape');
    await expectFocus(page, 'menuitem:File');
    await expect(bar(page).locator('[aria-expanded="true"]')).toHaveCount(0);
  });

  test('Enter runs an item and returns focus to its menu', async ({ page }) => {
    await bar(page).getByRole('menuitem', { name: 'Edit' }).focus();
    await page.keyboard.press('Enter');
    await expectFocus(page, 'menuitem:Undo');
    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('menubar-result')).toHaveText('edit: copy');
    await expectFocus(page, 'menuitem:Edit');
  });

  for (const shift of [false, true]) {
    test(`${shift ? 'Shift+Tab' : 'Tab'} from an open middle menu leaves the bar`, async ({
      page,
    }) => {
      await bar(page).getByRole('menuitem', { name: 'Edit' }).focus();
      await page.keyboard.press('ArrowDown');
      await expectFocus(page, 'menuitem:Undo');
      await pressTab(page, { shift });
      await expectFocus(page, shift ? 'button:Before the menubar' : 'button:After the menubar');
      await expect(bar(page).locator('[aria-expanded="true"]')).toHaveCount(0);
      // The bar's one tab stop is the menu that was open.
      await pressTab(page, { shift: !shift });
      await expectFocus(page, 'menuitem:Edit');
    });
  }

  test('a click opens a menu and a second click closes it', async ({ page }) => {
    const file = bar(page).getByRole('menuitem', { name: 'File' });
    await file.click();
    await expect(page.getByRole('menu', { name: 'File' })).toBeVisible();
    await file.click();
    await expect(page.getByRole('menu', { name: 'File' })).toBeHidden();
    if (clickFocusesButtons(page)) {
      await expectFocus(page, 'menuitem:File');
    }
  });

  const expanded = (page: Page) => bar(page).locator('[aria-expanded="true"]');
  const tabStops = (page: Page) => bar(page).locator('.hielo-menu__bar-item[tabindex="0"]');
  const setDir = (page: Page, dir: 'ltr' | 'rtl') =>
    setDirection(bar(page).locator('xpath=ancestor::section[1]'), dir);

  for (const [key, startsOpen] of [
    ['ArrowDown', false],
    ['ArrowRight', true],
  ] as const) {
    test(`Control+${key} leaves ${startsOpen ? 'open' : 'closed'} Edit alone`, async ({ page }) => {
      const edit = bar(page).getByRole('menuitem', { name: 'Edit' });
      const result = page.getByTestId('menubar-result');
      await edit.focus();
      if (startsOpen) {
        await page.keyboard.press('ArrowDown');
      }
      const initialFocus = startsOpen ? 'menuitem:Undo' : 'menuitem:Edit';
      await expectFocus(page, initialFocus);
      await expect(expanded(page)).toHaveText(startsOpen ? ['Edit'] : []);
      await expect(result).toBeEmpty();

      const observer = await page.evaluateHandle((arrow) => {
        const events: { isTrusted: boolean; defaultPrevented: boolean }[] = [];
        const controller = new AbortController();
        window.addEventListener(
          'keydown',
          (event) => {
            if (
              event.key === arrow &&
              event.ctrlKey &&
              !event.altKey &&
              !event.metaKey &&
              !event.shiftKey
            ) {
              events.push({ isTrusted: event.isTrusted, defaultPrevented: event.defaultPrevented });
            }
          },
          { signal: controller.signal },
        );
        return { events, controller };
      }, key);
      await page.keyboard.press(`Control+${key}`);
      const delivered = await observer.evaluate(({ events, controller }) => {
        controller.abort();
        return events;
      });
      await observer.dispose();

      expect(
        delivered.map((event) => event.isTrusted),
        'one trusted chord reached window',
      ).toEqual([true]);
      expect.soft(delivered[0]?.defaultPrevented, 'the menu consumed the chord').toBe(false);
      expect.soft(await focused(page), 'the chord moved focus').toBe(initialFocus);
      expect
        .soft(await expanded(page).allTextContents(), 'the chord changed the expanded menu')
        .toEqual(startsOpen ? ['Edit'] : []);
      await expect.soft(result, 'the chord ran an item').toBeEmpty();
    });
  }

  test('with a menu open, the mouse moving onto another bar item switches to its menu', async ({
    page,
  }) => {
    await bar(page).getByRole('menuitem', { name: 'File' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('menu', { name: 'File' })).toBeVisible();
    await bar(page).getByRole('menuitem', { name: 'Edit' }).hover();
    await expect(page.getByRole('menu', { name: 'Edit' }), 'hover did not open Edit').toBeVisible();
    await expect(page.getByRole('menu', { name: 'File' }), 'File stayed open').toBeHidden();
    await expect(expanded(page), 'expanded is not Edit alone').toHaveText(['Edit']);
    await expect.poll(() => focused(page), 'focus did not enter Edit').toBe('menuitem:Undo');
    // The bar's one tab stop moves with the menu, so leaving it another way and coming back by
    // reverse Tab lands on Edit.
    await expect(tabStops(page), 'the tab stop did not move to Edit').toHaveText(['Edit']);
    const after = page.getByRole('button', { name: 'After the menubar' });
    await after.click();
    await after.focus();
    await expect(page.getByRole('menu')).toHaveCount(0);
    await pressTab(page, { shift: true });
    await expect.poll(() => focused(page), 'reverse Tab did not reach Edit').toBe('menuitem:Edit');
  });

  test('the first click on a menu the mouse switched to keeps it open; the next closes it', async ({
    page,
  }) => {
    const edit = bar(page).getByRole('menuitem', { name: 'Edit' });
    await bar(page).getByRole('menuitem', { name: 'File' }).click();
    await edit.hover();
    await expect(page.getByRole('menu', { name: 'Edit' })).toBeVisible();
    await edit.click();
    await expect(
      page.getByRole('menu', { name: 'Edit' }),
      'the first click closed Edit',
    ).toBeVisible();
    await expect.poll(() => focused(page), 'the first click left the menu').toBe('menuitem:Undo');
    await edit.click();
    await expect(
      page.getByRole('menu', { name: 'Edit' }),
      'a second click left Edit open',
    ).toBeHidden();
  });

  test('Enter on the trigger of a menu the mouse switched to closes it as usual', async ({
    page,
  }) => {
    const edit = bar(page).getByRole('menuitem', { name: 'Edit' });
    await bar(page).getByRole('menuitem', { name: 'File' }).click();
    // The mouse stays on Edit while the keyboard acts.
    await edit.hover();
    await expect(page.getByRole('menu', { name: 'Edit' })).toBeVisible();
    await edit.focus();
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('menu', { name: 'Edit' }),
      'Enter on the trigger left Edit open',
    ).toBeHidden();
    await expectFocus(page, 'menuitem:Edit');
  });

  test('a mouse resting on an item switches only when it moves', async ({ page }) => {
    const edit = bar(page).getByRole('menuitem', { name: 'Edit' });
    await edit.hover();
    await bar(page).getByRole('menuitem', { name: 'File' }).focus();
    await page.keyboard.press('ArrowDown');
    await expect(expanded(page)).toHaveText(['File']);
    // The bar's layout changing under the resting pointer is not a move.
    await setDir(page, 'rtl');
    await expect.poll(() => focused(page), 'a reflow switched menus').toBe('menuitem:New');
    await setDir(page, 'ltr');
    const box = (await edit.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2 + 2, box.y + box.height / 2);
    await expect(expanded(page), 'a move within Edit did not switch').toHaveText(['Edit']);
  });

  test('with no menu open, hovering bar items opens nothing', async ({ page }) => {
    await page.getByRole('button', { name: 'Before the menubar' }).focus();
    await bar(page).getByRole('menuitem', { name: 'File' }).hover();
    await bar(page).getByRole('menuitem', { name: 'Edit' }).hover();
    await page.mouse.move(0, 0);
    await expect(expanded(page), 'a hover opened a menu').toHaveCount(0);
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expectFocus(page, 'button:Before the menubar');
  });

  test('the mouse does not switch menus while a typeahead prefix is being typed', async ({
    page,
  }) => {
    // A fixed clock keeps the prefix pending until the clock moves past its timeout.
    await page.clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
    await bar(page).getByRole('menuitem', { name: 'File' }).focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('o');
    await expectFocus(page, 'menuitem:Open');
    await bar(page).getByRole('menuitem', { name: 'Edit' }).hover();
    await expect(expanded(page), 'hover switched during typing').toHaveText(['File']);
    await expect.poll(() => focused(page), 'hover took focus during typing').toBe('menuitem:Open');
    await page.mouse.move(0, 0);
    await page.clock.setFixedTime(new Date('2026-01-01T00:00:01Z'));
    await bar(page).getByRole('menuitem', { name: 'Edit' }).hover();
    await expect(expanded(page), 'hover did not switch after typing').toHaveText(['Edit']);
  });

  // Each press reads the direction, so one change of `dir` between presses is honoured.
  test('Left and Right in an open menu open the visually adjacent menu in either direction', async ({
    page,
  }) => {
    const steps = async (expected: [string, string, string, string?][]) => {
      for (const [key, item, menu, why] of expected) {
        await page.keyboard.press(key);
        await expect.poll(() => focused(page), why ?? `${key} did not reach ${item}`).toBe(item);
        await expect(expanded(page), `${key} did not expand ${menu}`).toHaveText([menu]);
      }
    };
    await bar(page).getByRole('menuitem', { name: 'Edit' }).focus();
    await page.keyboard.press('ArrowDown');
    await steps([
      ['ArrowRight', 'menuitem:Zoom', 'View'],
      ['ArrowRight', 'menuitem:New', 'File'],
      ['ArrowLeft', 'menuitem:Zoom', 'View'],
    ]);
    await setDir(page, 'rtl');
    // Right to left the bar reads File, Edit, View from the right: Left is the next menu.
    const box = async (name: string) =>
      (await bar(page).getByRole('menuitem', { name }).boundingBox())!.x;
    expect(await box('Edit'), 'Edit is not left of File').toBeLessThan(await box('File'));
    await steps([
      ['ArrowRight', 'menuitem:Undo', 'Edit'],
      ['ArrowRight', 'menuitem:New', 'File'],
      ['ArrowLeft', 'menuitem:Undo', 'Edit'],
      ['ArrowLeft', 'menuitem:Zoom', 'View'],
      ['ArrowLeft', 'menuitem:New', 'File'],
    ]);
    // The bar's layout decides, not a menubar item that sets its own direction.
    await bar(page)
      .getByRole('menuitem', { name: 'Edit' })
      .evaluate((item: HTMLElement) => (item.style.direction = 'ltr'));
    await steps([
      ['ArrowLeft', 'menuitem:Undo', 'Edit'],
      ['ArrowLeft', 'menuitem:Zoom', 'View', 'Left from the ltr Edit item did not reach View'],
    ]);
  });

  test('Left and Right along the bar follow the reading direction', async ({ page }) => {
    await setDir(page, 'rtl');
    await bar(page).getByRole('menuitem', { name: 'File' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => focused(page), 'RTL Left did not reach Edit').toBe('menuitem:Edit');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => focused(page), 'RTL Right did not wrap').toBe('menuitem:View');
    // An item that sets its own direction still moves as the bar lays it out.
    const edit = bar(page).getByRole('menuitem', { name: 'Edit' });
    await edit.evaluate((item: HTMLElement) => (item.style.direction = 'ltr'));
    await edit.focus();
    await page.keyboard.press('ArrowLeft');
    await expect
      .poll(() => focused(page), 'ltr Edit Left did not reach View')
      .toBe('menuitem:View');
  });
});
