import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

export type Theme = 'light' | 'dark';
export type Density = 'comfortable' | 'compact';

export const COMBINATIONS: [Theme, Density][] = [
  ['light', 'comfortable'],
  ['light', 'compact'],
  ['dark', 'comfortable'],
  ['dark', 'compact'],
];

/** Chooses a page's theme and density through its own controls and waits until they settle. */
export async function chooseAppearance(page: Page, theme: Theme, density: Density): Promise<void> {
  await page.getByRole('radio', { name: theme === 'light' ? 'Light' : 'Dark' }).check();
  await page
    .getByRole('radio', { name: density === 'comfortable' ? 'Comfortable' : 'Compact' })
    .check();
  await expect(page.locator('html')).toHaveAttribute('data-hielo-theme', theme);
  await expect(page.locator('html')).toHaveAttribute('data-hielo-density', density);
  // Colours transition after a theme change; measure only the settled page.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (animation) =>
                animation instanceof CSSTransition && animation.playState === 'running',
            ).length,
      ),
    )
    .toBe(0);
}

/** Opens the primitives page in a theme and density, chosen through its own controls. */
export async function openPrimitives(
  page: Page,
  { theme = 'light', density = 'comfortable' }: { theme?: Theme; density?: Density } = {},
): Promise<void> {
  await page.goto('/#/primitives');
  await chooseAppearance(page, theme, density);
}

/** Opens the custom table composed from the primitives, as a native table or a grid. */
export async function openCustomTable(
  page: Page,
  {
    theme = 'light',
    density = 'comfortable',
    mode = 'native',
  }: { theme?: Theme; density?: Density; mode?: 'native' | 'grid' } = {},
): Promise<void> {
  await page.goto('/#/table/custom');
  await chooseAppearance(page, theme, density);
  await page.getByRole('radio', { name: mode === 'native' ? 'Native table' : 'Grid' }).check();
  await expect(
    page.getByRole(mode === 'native' ? 'table' : 'grid', { name: 'Custom objects' }),
  ).toBeVisible();
  await expect(page.locator('tbody tr[data-row-key]')).toHaveCount(10);
}

// Every WCAG A and AA rule axe implements: the 2.1 and 2.2 tags add criteria rather than
// restate the 2.0 ones, so all five are needed.
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

// Firefox under Playwright 1.65.1 stops the page when certain axe rules run over certain
// regions; page script should never stop the browser, so these are engine defects. Each scan
// option names one: Firefox then runs every other rule over the whole page and that rule over
// everything outside the region; Chromium and WebKit run every rule everywhere.
// - fileBrowserTree: label-content-name-mismatch over the file browser's tree, every time while
//   a failed folder load is shown and in about one run of eight with a remote branch open
//   (reproduced 2026-11-24; every other rule over the same states passes).
// - choiceList: aria-input-field-name over a listbox that has had focus (reproduced 2026-11-25
//   by bisecting the rules; every other rule passes). The specs find listboxes by their names,
//   which proves them in every engine. With a choice list open the rule stops the page wherever
//   it runs, so that scan is not run in Firefox (`choice.spec.ts`).
const FIREFOX_SCOPED = {
  fileBrowserTree: { rule: 'label-content-name-mismatch', region: '[role="tree"]' },
  choiceList: { rule: 'aria-input-field-name', region: '[role="listbox"]' },
} as const;

/** The axe-detectable WCAG A and AA violations on the page as it is now. */
export async function axeViolations(
  page: Page,
  options: { [K in keyof typeof FIREFOX_SCOPED]?: boolean } = {},
): Promise<string[]> {
  const firefox = page.context().browser()?.browserType().name() === 'firefox';
  const scoped = firefox
    ? Object.entries(FIREFOX_SCOPED)
        .filter(([option]) => options[option as keyof typeof FIREFOX_SCOPED] === true)
        .map(([, scope]) => scope)
    : [];
  const builder = new AxeBuilder({ page }).withTags(WCAG_TAGS);
  if (scoped.length > 0) {
    builder.disableRules(scoped.map((scope) => scope.rule));
  }
  const results = await builder.analyze();
  for (const { rule, region } of scoped) {
    const outside = await new AxeBuilder({ page }).withRules([rule]).exclude(region).analyze();
    results.violations.push(...outside.violations);
  }
  return results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
  );
}

/** The element that has focus, as `role:name` (an input shows its value). */
export async function focused(page: Page): Promise<string> {
  return page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element) {
      return 'none';
    }
    if (element instanceof HTMLInputElement) {
      return `input:${element.value}`;
    }
    const role = element.getAttribute('role') ?? element.tagName.toLowerCase();
    const label =
      element.dataset['label'] ??
      element.getAttribute('aria-label') ??
      (element.getAttribute('aria-labelledby')
        ? document.getElementById(element.getAttribute('aria-labelledby')!)?.textContent
        : null) ??
      element.querySelector('.hielo-menu__text')?.textContent ??
      element.textContent;
    return `${role}:${(label ?? '').trim().replace(/\s+/g, ' ')}`;
  });
}

/**
 * The key that moves focus to the next control in the page's own sequential order. Safari on
 * macOS moves Tab only between text fields and elements with a `tabindex`, passing over buttons
 * and links, unless the user turns on full keyboard access; Option+Tab reaches every control. Playwright's WebKit follows
 * that on macOS only (on Linux its Tab reaches buttons), so WebKit on macOS presses Alt+Tab.
 * Use it only where the browser moves focus; where Hielo handles Tab itself (inside a grid
 * cell's content, Shift+Tab in an open menu) press plain Tab, which Hielo handles the same way.
 */
export function tabKey(page: Page, options: { shift?: boolean } = {}): string {
  const engine = page.context().browser()?.browserType().name();
  const key = engine === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  return options.shift ? `Shift+${key}` : key;
}

/** Moves focus to the next (or, with `shift`, previous) control in sequential order. */
export async function pressTab(page: Page, options: { shift?: boolean } = {}): Promise<void> {
  await page.keyboard.press(tabKey(page, options));
}

/**
 * Whether a click on a button focuses it: Safari on macOS leaves focus where it was (the
 * platform's convention), as Playwright's WebKit does there; every other engine focuses it.
 */
export function clickFocusesButtons(page: Page): boolean {
  const engine = page.context().browser()?.browserType().name();
  return !(engine === 'webkit' && process.platform === 'darwin');
}

/**
 * Whether the engine forces colours when `forced-colors: active` is emulated. WebKit matches the
 * media query, so the theme's own substitutions apply, but it has no forced-colours mode: authored
 * colours stay as written and `forced-color-adjust` is not a property. A test of what the browser
 * itself forces skips there.
 */
export function forcesColors(page: Page): boolean {
  return page.context().browser()?.browserType().name() !== 'webkit';
}
export const NO_FORCED_COLOURS = 'WebKit has no forced-colours mode to force these colours';

/** Waits until focus is on the described element: focus moves after native toggle events. */
export async function expectFocus(page: Page, expected: string): Promise<void> {
  await expect.poll(() => focused(page)).toBe(expected);
}

/** Opens a table showcase, waiting until its first rows are shown. */
export async function openTable(
  page: Page,
  variant: 'local' | 'remote' = 'local',
  { theme = 'light', density = 'comfortable' }: { theme?: Theme; density?: Density } = {},
): Promise<void> {
  await page.goto(variant === 'local' ? '/#/table' : '/#/table/remote');
  await page.getByRole('radio', { name: theme === 'light' ? 'Light' : 'Dark' }).check();
  await page
    .getByRole('radio', { name: density === 'comfortable' ? 'Comfortable' : 'Compact' })
    .check();
  await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
}

/** The property filter's input: "Filter <label>". */
export const filterInput = (page: Page, name: string | RegExp = /^Filter /) =>
  page.getByRole('combobox', { name });

/** Types a phrase such as `Size in bytes < 1000` into a property filter and commits it. */
export async function addFilter(
  page: Page,
  phrase: string,
  name: string | RegExp = /^Filter /,
): Promise<void> {
  const input = filterInput(page, name);
  await input.fill(phrase);
  await input.press('Enter');
}

/** The row-header text of each shown row, in order. */
export function rowNames(page: Page): Promise<string[]> {
  return page
    .locator('tbody tr th[scope="row"]')
    .evaluateAll((cells) =>
      cells.map((cell) => (cell.querySelector('.hielo-edit__value') ?? cell).textContent!.trim()),
    );
}

/** Opens the file browser on a dataset and view, waiting until its first items are shown. */
export async function openFileBrowser(
  page: Page,
  {
    data = 'local',
    view = 'tree',
    theme = 'light',
    density = 'comfortable',
  }: {
    data?: 'local' | 'remote';
    view?: 'tree' | 'table';
    theme?: Theme;
    density?: Density;
  } = {},
): Promise<void> {
  await page.goto(data === 'local' ? '/#/files' : '/#/files/remote');
  await chooseAppearance(page, theme, density);
  await page.getByRole('radio', { name: view === 'tree' ? 'Tree' : 'Table', exact: true }).check();
  const first =
    view === 'tree'
      ? page.getByRole('treeitem').first()
      : page.locator('tbody tr[data-row-key]').first();
  await expect(first).toBeVisible();
}

/** Opens a large fixture with virtualization on: `#/scale/<fixture>/<view>`. */
export async function openScale(
  page: Page,
  {
    fixture,
    view,
    theme = 'light',
    density = 'comfortable',
  }: {
    fixture: 'flat' | 'deep' | 'wide' | 'remote';
    view: 'table' | 'treegrid' | 'tree';
    theme?: Theme;
    density?: Density;
  },
): Promise<void> {
  await page.goto(`/#/scale/${fixture}/${view}`);
  await chooseAppearance(page, theme, density);
  const first =
    view === 'tree'
      ? page.getByRole('treeitem').first()
      : page.locator('tbody tr[data-row-key]').first();
  await expect(first).toBeVisible();
}

// The number of lines the first occurrence of a word inside one element occupies, measured on
// that word's own text node, so an icon or disclosure beside it cannot count as a line.
export function wordLines(scope: Locator, word: string): Promise<number> {
  return scope.evaluate((root, wanted) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const at = node.textContent?.indexOf(wanted) ?? -1;
      if (at >= 0) {
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + wanted.length);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
      }
    }
    return 0;
  }, word);
}

/**
 * Records every text the live regions matching `regions` take from now on, so a test can find
 * an announcement whatever was said after it. What a region holds when recording starts was
 * said before.
 */
export async function recordAnnouncements(
  page: Page,
  regions = '[aria-live]',
): Promise<() => Promise<string[]>> {
  const log = await page.evaluate((selector) => {
    const logs = ((window as unknown as { said?: string[][] }).said ??= []);
    const said: string[] = [];
    logs.push(said);
    const last = new Map<Element, string>();
    const text = (region: Element) => (region.textContent ?? '').trim();
    for (const region of document.querySelectorAll(selector)) {
      last.set(region, text(region));
    }
    new MutationObserver(() => {
      for (const region of document.querySelectorAll(selector)) {
        const now = text(region);
        if (now !== '' && now !== last.get(region)) {
          said.push(now);
        }
        last.set(region, now);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
    return logs.length - 1;
  }, regions);
  return () =>
    page.evaluate((index) => (window as unknown as { said: string[][] }).said[index]!, log);
}
