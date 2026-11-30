import { expect, test, type Locator, type Page } from '@playwright/test';

import { openPrimitives } from './fixtures';

// LiveRegion with supplied content in a real browser. The examples are in the live-region
// section of the primitives page; the server-rendered paragraph is in the hydration fixture.
// The page clock is paused, so the announcer's 100 ms delay passes only when a test runs it,
// and a page-side observer samples the region's text at each of its deliveries, in order.

const DELAY = 100;
const section = (page: Page) => page.locator('#example-live-region');
const row = (page: Page, button: RegExp) =>
  section(page)
    .locator('.hielo-space-between--horizontal')
    .filter({ has: page.getByRole('button', { name: button }) });
const draftRow = (page: Page) => row(page, /^Save draft$/);
const fileRow = (page: Page) => row(page, /^Add file$/);
const uploadRow = (page: Page) => row(page, /upload status$/);

async function open(page: Page) {
  await page.clock.install();
  await openPrimitives(page);
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
}

// Samples the container's region text at each observer delivery; '(none)' while it has none.
const record = (container: Locator) =>
  container.evaluate((root) => {
    const log: string[] = [];
    (root as unknown as { liveLog: string[] }).liveLog = log;
    const read = () => {
      const region = root.querySelector('[aria-live]');
      const text = region ? (region.textContent ?? '').trim() : '(none)';
      if (log.at(-1) !== text) log.push(text);
    };
    read();
    new MutationObserver(read).observe(root, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
const shown = (container: Locator) =>
  container.evaluate((root) => [...(root as unknown as { liveLog: string[] }).liveLog]);

test('changes inside one delay are announced once, as the last text', async ({ page }) => {
  await open(page);
  const draft = draftRow(page);
  await record(draft);
  await draft.locator('[aria-live]').evaluate((region) => region.setAttribute('data-kept', ''));
  const save = page.getByRole('button', { name: 'Save draft' });
  await save.click();
  await save.click();
  await expect(draft.locator('.hielo-live-source')).toHaveText('Draft 2 saved');
  await page.clock.runFor(DELAY - 1);
  expect(await shown(draft), 'written before the delay').toEqual(['']);
  await page.clock.runFor(1);
  expect(await shown(draft), 'not the last text, once').toEqual(['', 'Draft 2 saved']);
  await expect(draft.locator('[aria-live]'), 'the region was replaced').toHaveAttribute(
    'data-kept',
    '',
  );
  const box = await draft.locator('.hielo-live-source').boundingBox();
  expect(box?.width ?? 0, 'the visible content is clipped').toBeGreaterThan(20);
});

test('emptied content withdraws a pending message, and its return is announced again', async ({
  page,
}) => {
  await open(page);
  const draft = draftRow(page);
  await record(draft);
  const save = page.getByRole('button', { name: 'Save draft' });
  const discard = page.getByRole('button', { name: 'Discard' });
  await save.click();
  await discard.click();
  await page.clock.runFor(2 * DELAY);
  expect(await shown(draft), 'a withdrawn message landed').toEqual(['']);
  await save.click();
  await page.clock.runFor(DELAY);
  await discard.click();
  await save.click();
  await page.clock.runFor(DELAY);
  expect(await shown(draft), 'the returning text was not written again').toEqual([
    '',
    'Draft 1 saved',
    '',
    'Draft 1 saved',
  ]);
});

test('a region mounted with its content writes it after the delay', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  const upload = uploadRow(page);
  await record(upload);
  const toggle = upload.getByRole('button');
  await toggle.click();
  expect(await shown(upload), 'inserted with its message').toEqual(['(none)', '']);
  await page.clock.runFor(DELAY - 1);
  expect(await shown(upload), 'written before the delay').toEqual(['(none)', '']);
  await page.clock.runFor(1);
  // Each element boundary is a word break: "complete" and "3" are in separate elements.
  expect(await shown(upload), 'not written, or words run together').toEqual([
    '(none)',
    '',
    'Upload complete 3 files',
  ]);
  await toggle.click();
  // From here, record the observers and timeouts the next mount creates and what ends them.
  await page.evaluate(() => {
    const probe = window as unknown as { liveCleanup: unknown };
    const observers: { target: Node | null; disconnected: boolean }[] = [];
    const timeouts: { id: number; ms: number; cleared: boolean }[] = [];
    probe.liveCleanup = { observers, timeouts };
    const Native = window.MutationObserver;
    window.MutationObserver = class extends Native {
      record = { target: null as Node | null, disconnected: false };
      constructor(callback: MutationCallback) {
        super(callback);
        observers.push(this.record);
      }
      override observe(target: Node, options?: MutationObserverInit) {
        this.record.target = target;
        super.observe(target, options);
      }
      override disconnect() {
        this.record.disconnected = true;
        super.disconnect();
      }
    };
    const set = window.setTimeout;
    const clear = window.clearTimeout;
    window.setTimeout = ((handler: TimerHandler, ms?: number, ...rest: unknown[]) => {
      const id = set(handler, ms, ...rest);
      timeouts.push({ id, ms: ms ?? 0, cleared: false });
      return id;
    }) as typeof window.setTimeout;
    window.clearTimeout = ((id?: number) => {
      for (const timeout of timeouts) if (timeout.id === id) timeout.cleared = true;
      clear(id);
    }) as typeof window.clearTimeout;
  });
  await toggle.click();
  const departing = await page.evaluate(() => {
    const { observers, timeouts } = (
      window as unknown as {
        liveCleanup: {
          observers: { target: Node | null; disconnected: boolean }[];
          timeouts: { ms: number; cleared: boolean }[];
        };
      }
    ).liveCleanup;
    const source = Array.from(
      document.querySelectorAll('#example-live-region .hielo-live-source'),
    ).find((element) => element.textContent?.startsWith('Upload complete'));
    return {
      observed: observers.filter((observer) => observer.target === source).length,
      pending: timeouts.filter((timeout) => timeout.ms === 100 && !timeout.cleared).length,
    };
  });
  expect(departing, 'the mounted source is unobserved or has no pending write').toEqual({
    observed: 1,
    pending: 1,
  });
  // Unmount before the delay: the departing source's observer and timeout must both end.
  await toggle.click();
  const ended = await page.evaluate(() => {
    const { observers, timeouts } = (
      window as unknown as {
        liveCleanup: {
          observers: { target: Node | null; disconnected: boolean }[];
          timeouts: { ms: number; cleared: boolean }[];
        };
      }
    ).liveCleanup;
    const mine = observers.filter((observer) => observer.target !== null);
    return {
      connected: mine.filter((observer) => !observer.disconnected).length,
      pending: timeouts.filter((timeout) => timeout.ms === 100 && !timeout.cleared).length,
    };
  });
  expect(ended.connected, 'unmount left the source observed').toBe(0);
  expect(ended.pending, 'unmount left its write pending').toBe(0);
  await toggle.click();
  await page.clock.runFor(DELAY);
  const log = await shown(upload);
  expect(log.slice(3), 'the remount did not announce once').toEqual([
    '(none)',
    '',
    '(none)',
    '',
    'Upload complete 3 files',
  ]);
  expect(errors).toEqual([]);
});

test('an in-place text edit is announced; equivalent markup is not', async ({ page }) => {
  await open(page);
  const upload = uploadRow(page);
  await upload.getByRole('button').click();
  await page.clock.runFor(DELAY);
  await record(upload);
  const source = upload.locator('.hielo-live-source');
  // Edit the nested text node itself, as a characterData mutation.
  await source.evaluate((element) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.textContent === '3 files') (node as Text).data = '4 files';
    }
  });
  await page.clock.runFor(DELAY);
  expect(await shown(upload), 'a nested text edit was missed').toEqual([
    'Upload complete 3 files',
    '',
    'Upload complete 4 files',
  ]);
  await source.evaluate((element) =>
    element.replaceChildren(...Array.from(element.childNodes, (node) => node.cloneNode(true))),
  );
  await page.clock.runFor(2 * DELAY);
  expect(await shown(upload), 'unchanged text was announced again').toEqual([
    'Upload complete 3 files',
    '',
    'Upload complete 4 files',
  ]);
});

test('visually hidden content stays hidden under a display class; its region is exposed', async ({
  page,
}) => {
  await open(page);
  const files = fileRow(page);
  const region = files.locator('[aria-live]');
  const source = files.locator('.hielo-live-source');
  await source.evaluate((element) => element.classList.add('hielo-space-between'));
  const hidden = await source.evaluate((element) => ({
    display: getComputedStyle(element).display,
    inert: (element as HTMLElement).inert,
  }));
  expect(hidden, 'the hidden content is shown or reachable').toEqual({
    display: 'none',
    inert: true,
  });
  await page.getByRole('button', { name: 'Add file' }).click();
  await expect(files.getByTestId('file-count')).toHaveText('1');
  await page.clock.runFor(DELAY);
  await expect(region).toHaveText('Files queued: 1');
  const exposure = await region.evaluate((element) => ({
    excluded: element.closest('[hidden], [aria-hidden="true"], [inert]') !== null,
    displayed: getComputedStyle(element).display !== 'none',
    visibility: getComputedStyle(element).visibility,
  }));
  expect(exposure, 'the region is hidden from assistive technology').toEqual({
    excluded: false,
    displayed: true,
    visibility: 'visible',
  });
  const box = await region.boundingBox();
  expect(
    Math.max(box?.width ?? 99, box?.height ?? 99),
    'the hidden region is not clipped',
  ).toBeLessThanOrEqual(1);
});

test('hydration adopts the span pair and writes after the delay', async ({ page }) => {
  // A div would be moved out of the paragraph by the HTML parser.
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || /hydrat/i.test(message.text())) {
      problems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 1000);
  await page.goto('/hydration.html');
  type Probe = {
    hieloServerLive: Element | null;
    hieloServerLiveSource: Element | null;
    hieloServerLiveText: string | null;
    hieloServerLiveParagraph: string | null;
    hieloHydrated?: boolean;
  };
  // Recorded by the page's inline script as the browser parsed the server markup.
  const parsed = await page.evaluate(() => {
    const probe = window as unknown as Probe;
    return {
      region: probe.hieloServerLive !== null,
      source: probe.hieloServerLiveSource?.textContent?.trim(),
      text: probe.hieloServerLiveText,
      paragraph: probe.hieloServerLiveParagraph,
    };
  });
  // No whitespace beside the inline content: it would show before the period.
  expect(parsed, 'the server markup lost the pair from its paragraph').toEqual({
    region: true,
    source: 'Draft 1 saved',
    text: '',
    paragraph: 'Draft 1 saved.',
  });
  await page.waitForFunction(() => (window as unknown as Probe).hieloHydrated === true);
  const adopted = () =>
    page.evaluate(() => {
      const probe = window as unknown as Probe;
      return {
        region: probe.hieloServerLive === document.querySelector('#app .probe-live > [aria-live]'),
        source:
          probe.hieloServerLiveSource ===
          document.querySelector('#app .probe-live > :not([aria-live])'),
        text: probe.hieloServerLive?.textContent,
        paragraph: document.querySelector('#app .probe-live')?.textContent,
      };
    });
  expect(await adopted(), 'written before the delay, or whitespace beside the content').toEqual({
    region: true,
    source: true,
    text: '',
    paragraph: 'Draft 1 saved.',
  });
  await page.clock.runFor(DELAY - 1);
  expect((await adopted()).text, 'written before the delay').toBe('');
  await page.clock.runFor(1);
  expect(await adopted(), 'the hydrated region did not receive the message').toEqual({
    region: true,
    source: true,
    text: 'Draft 1 saved',
    paragraph: 'Draft 1 savedDraft 1 saved.',
  });
  expect(problems).toEqual([]);
});
