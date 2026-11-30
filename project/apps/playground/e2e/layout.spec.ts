import { expect, test, type Locator, type Page } from '@playwright/test';

import { COMBINATIONS, openPrimitives, pressTab } from './fixtures';

// SpaceBetween, Box and Grid, rendered: their computed spacing follows the tokens where they
// sit, Grid reflows from its own width, nothing clips, and the plain-class path matches the
// components. The layout example is on the primitives page.

// A token's value as the given element sees it, in pixels.
const token = (target: Locator, name: string) =>
  target.evaluate((element, property) => {
    const probe = document.createElement('div');
    probe.style.width = `var(${property})`;
    element.append(probe);
    const width = getComputedStyle(probe).width;
    probe.remove();
    return width;
  }, name);

const region = (page: Page) => page.getByTestId('layout-region');
const grid = (page: Page) => page.getByTestId('layout-grid');

async function setWidth(page: Page, rem: number) {
  const slider = page.getByRole('slider', { name: 'Region width', exact: true });
  await slider.fill(String(rem));
  await expect(region(page)).toHaveCSS('width', `${rem * 16}px`);
}

// The number of columns the cards occupy: their distinct left edges.
const columns = (page: Page) =>
  grid(page)
    .locator(':scope > *')
    .evaluateAll(
      (cards) => new Set(cards.map((card) => Math.round(card.getBoundingClientRect().left))).size,
    );

for (const [theme, density] of COMBINATIONS) {
  test.describe(`${theme} ${density}`, () => {
    test.beforeEach(async ({ page }) => {
      await openPrimitives(page, { theme, density });
      await page.getByTestId('layout-region').scrollIntoViewIfNeeded();
    });

    test('each modifier applies its property at the token where it sits', async ({ page }) => {
      // A rule with the right class and the wrong property or step passes every class check.
      const host = page.getByTestId('layout-region');
      const results = await host.evaluate((element) => {
        const read = (classes: string, property: string) => {
          const probe = document.createElement(classes.includes('box') ? 'p' : 'div');
          probe.className = classes;
          element.append(probe);
          const value = getComputedStyle(probe).getPropertyValue(property);
          probe.remove();
          return value;
        };
        const step = (n: number) => {
          const probe = document.createElement('div');
          probe.style.width = `var(--hielo-space-${n})`;
          element.append(probe);
          const width = getComputedStyle(probe).width;
          probe.remove();
          return width;
        };
        const font = (n: number) => {
          const probe = document.createElement('div');
          probe.style.fontSize = `var(--hielo-font-size-${n})`;
          element.append(probe);
          const size = getComputedStyle(probe).fontSize;
          probe.remove();
          return size;
        };
        const wrong: string[] = [];
        const check = (classes: string, property: string, expected: string) => {
          const actual = read(classes, property);
          if (actual !== expected) wrong.push(`${classes} ${property}: ${actual} not ${expected}`);
        };
        for (const n of [1, 2, 3, 4, 5, 6]) {
          const gap = n === 4 ? '' : ` hielo-space-between--size-${n}`;
          check(`hielo-space-between${gap}`, 'row-gap', step(n));
          check(`hielo-grid${n === 4 ? '' : ` hielo-grid--size-${n}`}`, 'column-gap', step(n));
          check(`hielo-box hielo-box--padding-${n}`, 'padding-left', step(n));
          check(`hielo-box hielo-box--padding-block-${n}`, 'padding-top', step(n));
          check(`hielo-box hielo-box--padding-block-${n}`, 'padding-left', '0px');
          check(`hielo-box hielo-box--padding-inline-${n}`, 'padding-right', step(n));
          check(`hielo-box hielo-box--margin-${n}`, 'margin-bottom', step(n));
          check(`hielo-box hielo-box--margin-block-${n}`, 'margin-top', step(n));
          check(`hielo-box hielo-box--margin-inline-${n}`, 'margin-right', step(n));
          check(`hielo-box hielo-box--margin-inline-start-${n}`, 'margin-left', step(n));
          check(`hielo-box hielo-box--margin-inline-start-${n}`, 'margin-right', '0px');
        }
        // No gap on either axis, alone and beside a size class an author also writes.
        for (const axis of ['column-gap', 'row-gap']) {
          check('hielo-grid hielo-grid--no-gap', axis, '0px');
          check('hielo-grid hielo-grid--size-6 hielo-grid--no-gap', axis, '0px');
        }
        // A side wins over its axis, and an axis over the whole box.
        check(
          'hielo-box hielo-box--margin-6 hielo-box--margin-inline-2 hielo-box--margin-inline-start-1',
          'margin-left',
          step(1),
        );
        check('hielo-box hielo-box--margin-6 hielo-box--margin-inline-2', 'margin-right', step(2));
        for (const n of [1, 2, 3])
          check(`hielo-box hielo-box--font-size-${n}`, 'font-size', font(n));
        for (const align of ['start', 'center', 'end']) {
          check(`hielo-space-between hielo-space-between--align-${align}`, 'align-items', align);
        }
        check('hielo-space-between', 'flex-direction', 'column');
        check('hielo-space-between hielo-space-between--horizontal', 'flex-direction', 'row');
        const secondary = document.createElement('p');
        secondary.style.color = 'var(--hielo-color-text-secondary)';
        element.append(secondary);
        check('hielo-box hielo-box--secondary', 'color', getComputedStyle(secondary).color);
        secondary.remove();
        check('hielo-space-between hielo-space-between--horizontal', 'flex-wrap', 'wrap');
        check('hielo-box', 'margin-top', '0px');
        return wrong;
      });
      expect(results).toEqual([]);
    });

    test('a gap follows the density where the layout sits, including a nested one', async ({
      page,
    }) => {
      // A fixed length would ignore density; the nested compact row must use compact steps.
      const row = page.getByTestId('layout-component-row');
      await expect(row).toHaveCSS('column-gap', await token(row, '--hielo-space-3'));
      const compact = page.getByTestId('layout-compact');
      const compactStep = await compact.evaluate(() => {
        const probe = document.createElement('div');
        probe.dataset['hieloDensity'] = 'compact';
        probe.style.width = 'var(--hielo-space-4)';
        document.body.append(probe);
        const width = getComputedStyle(probe).width;
        probe.remove();
        return width;
      });
      await expect(compact).toHaveCSS('column-gap', compactStep);
    });
  });
}

test('Box floats to the requested logical side and wraps surrounding content', async ({ page }) => {
  await openPrimitives(page);

  const flow = (host: Locator, edge: 'left' | 'right') =>
    host.evaluate((element, edge) => {
      const [box, first, continuation] = Array.from(element.children);
      const frame = element.getBoundingClientRect();
      const label = box!.getBoundingClientRect();
      const line = first!.getBoundingClientRect();
      const next = continuation!.getBoundingClientRect();
      const verticallyOverlaps = line.top < label.bottom && line.bottom > label.top;
      const beside = edge === 'left' ? line.left >= label.right : line.right <= label.left;
      return {
        float: getComputedStyle(box!).cssFloat,
        atEdge: label[edge] === frame[edge],
        alongside: verticallyOverlaps && beside,
        startsBelow: line.top >= label.bottom,
        continuesBelow: next.top >= label.bottom,
      };
    }, edge);
  const wrapped = { atEdge: true, alongside: true, continuesBelow: true };

  for (const path of ['component', 'plain']) {
    for (const side of ['start', 'end']) {
      const host = page.getByTestId(`layout-float-${path}-${side}`);
      for (const direction of ['ltr', 'rtl']) {
        await host.evaluate(
          (element, direction) => element.setAttribute('dir', direction),
          direction,
        );
        const edge = (side === 'start') === (direction === 'ltr') ? 'left' : 'right';
        expect(await flow(host, edge), `${path} ${side} ${direction}`).toMatchObject(wrapped);
      }
    }
  }

  const host = page.getByTestId('layout-float-default');
  expect(await flow(host, 'left'), 'omitted float in normal flow').toMatchObject({
    float: 'none',
    startsBelow: true,
  });
  await page.addStyleTag({
    content: ':where([data-testid="layout-float-default"] > .hielo-box) { float: inline-start; }',
  });
  expect(await flow(host, 'left'), 'omitted float with caller styling').toMatchObject(wrapped);
});

test('the Grid reflows from its own width at a fixed viewport', async ({ page }) => {
  // A viewport media or container breakpoint would leave the columns unchanged here.
  await openPrimitives(page);
  const viewport = page.viewportSize();
  await setWidth(page, 40);
  const wide = await columns(page);
  expect(wide, 'the wide region has one column').toBeGreaterThan(1);
  await setWidth(page, 16);
  expect(await columns(page), 'the narrow region kept several columns').toBe(1);
  await setWidth(page, 40);
  expect(await columns(page)).toBe(wide);
  expect(page.viewportSize()).toEqual(viewport);
});

test('a Grid with gap none renders no gap on either axis', async ({ page }) => {
  // The class the component emits carries no size modifier, unlike the plain-class probes.
  await openPrimitives(page);
  const flush = page.getByTestId('layout-flush-grid');
  await expect(flush).toHaveCSS('column-gap', '0px');
  await expect(flush).toHaveCSS('row-gap', '0px');
});

test("a nested Grid uses its own minimum, not its parent's", async ({ page }) => {
  // The outer Grid's minColumnWidth (30rem) must keep it to one column, and the inner Grid's
  // public minimum (6rem) must give it six; inheriting 30rem would give one, and the 14rem
  // default two.
  await openPrimitives(page);
  await setWidth(page, 40);
  const occupied = (testid: string) =>
    page
      .getByTestId(testid)
      .locator(':scope > *')
      .evaluateAll(
        (items) => new Set(items.map((item) => Math.round(item.getBoundingClientRect().left))).size,
      );
  expect(await occupied('layout-outer-grid'), 'the outer Grid ignored its minimum').toBe(1);
  expect(await occupied('layout-inner-grid'), 'the inner Grid took another minimum').toBe(6);
});

// A twelve-column Grid's tracks, from its measured box and column gap, and the drawn box of
// one of its items as columns from the Grid's start side: the left in a left-to-right Grid,
// the right in a right-to-left one.
async function twelveTracks(grid: Locator) {
  const frame = (await grid.boundingBox())!;
  const style = await grid.evaluate((element) => {
    const computed = getComputedStyle(element);
    return { gap: computed.columnGap, direction: computed.direction };
  });
  const gap = style.gap === 'normal' ? 0 : parseFloat(style.gap);
  const track = (frame.width - 11 * gap) / 12;
  const step = track + gap;
  return {
    frame,
    gap,
    step,
    // Fails with the item's text when its drawn start or width is off by a pixel or more.
    async place(item: Locator, start: number, columns: number) {
      const box = (await item.boundingBox())!;
      const name = await item.textContent();
      const edge =
        style.direction === 'rtl' ? frame.x + frame.width - (box.x + box.width) : box.x - frame.x;
      expect(Math.abs(edge - start * step), `${name} starts at the wrong column`).toBeLessThan(1);
      expect(
        Math.abs(box.width - (columns * track + (columns - 1) * gap)),
        `${name} spans the wrong width`,
      ).toBeLessThan(1);
      return box;
    },
  };
}

test('a twelve-column Grid spans, offsets, pushes and pulls its items', async ({ page }) => {
  // Each item's drawn box against the twelve tracks the Grid's width and gap give: a wrong
  // step formula, an offset that ignores the gap, a push or pull that reorders the items
  // instead of moving the boxes, or a default other than the full row lands elsewhere.
  await openPrimitives(page);
  await setWidth(page, 40);
  const grid = page.getByTestId('layout-twelve-grid');
  const tracks = await twelveTracks(grid);
  expect(tracks.gap, 'the Grid has no gap to step over').toBeGreaterThan(0);
  const items = grid.locator(':scope > *');
  await expect(items).toHaveText([
    'Overview',
    'Requests',
    'Errors',
    'Latency',
    'Alarms',
    'Traffic',
  ]);
  const rows = [];
  for (const [index, start, columns] of [
    [0, 0, 12],
    [1, 0, 8],
    [2, 8, 4],
    [3, 3, 6],
    // Alarms comes first in the source but is drawn after Traffic, on the same row.
    [4, 8, 4],
    [5, 0, 8],
  ]) {
    rows.push(Math.round((await tracks.place(items.nth(index!), start!, columns!)).y));
  }
  expect(rows[2], 'span 8 and span 4 did not share a row').toBe(rows[1]);
  expect(rows[5], 'the pushed and pulled pair did not share a row').toBe(rows[4]);
  expect(new Set(rows).size, 'the items took the wrong rows').toBe(4);
});

test('twelve-column placement keeps slots, Tab order, direction and nested gaps', async ({
  page,
}) => {
  // A shift that moves later items, a reorder by DOM or order, an offset taken from the item's
  // own direction, a wrapped nested Grid stepping by the wrong gap, or placement rules that
  // still apply once the mode is off would each put a box elsewhere.
  await openPrimitives(page);
  const flowGrid = page.getByTestId('layout-twelve-flow');
  const flow = await twelveTracks(flowGrid);
  expect(flow.frame.width % 1, 'the Grid width is not fractional').not.toBe(0);
  const item = (name: string) =>
    flowGrid.locator(':scope > *').filter({ hasText: new RegExp(`^${name}$`) });
  await flow.place(item('Shifted'), 8, 4);
  await flow.place(item('Following'), 4, 4);
  await flow.place(item('Clamped offset'), 4, 8);
  await flow.place(item('Unshifted'), 0, 6);
  const overflowing = await flow.place(item('Overflowing'), 16, 6);
  expect(overflowing.x, 'the overflowing shift stayed inside the Grid').toBeGreaterThan(
    flow.frame.x + flow.frame.width,
  );
  await flow.place(item('Push and pull'), 2, 6);

  // The drawn order is Following then Shifted, but Tab follows the source.
  await page.getByRole('button', { name: 'Shifted', exact: true }).focus();
  await pressTab(page);
  await expect(page.getByRole('button', { name: 'Following', exact: true })).toBeFocused();

  const flush = await twelveTracks(page.getByTestId('layout-twelve-flush'));
  expect(flush.gap).toBe(0);
  await flush.place(page.getByTestId('layout-twelve-flush').getByText('Flush'), 3, 3);

  const rtlGrid = page.getByTestId('layout-twelve-rtl');
  const rtl = await twelveTracks(rtlGrid);
  await rtl.place(rtlGrid.locator(':scope > *', { hasText: 'Own direction' }), 2, 4);
  await rtl.place(rtlGrid.locator(':scope > *', { hasText: 'Pushed' }), 8, 4);

  // A font-relative gap resolves once, on the Grid: an item in smaller type still steps by it.
  const emGrid = page.getByTestId('layout-twelve-em');
  const em = await twelveTracks(emGrid);
  expect(em.gap, 'the em gap did not follow the Grid font size').toBe(20);
  await em.place(emGrid.getByText('Small type'), 3, 6);

  const outer = await twelveTracks(page.getByTestId('layout-twelve-outer'));
  const inner = await twelveTracks(page.getByTestId('layout-twelve-inner'));
  expect(inner.gap, 'the nested Grid shares its parent gap').not.toBe(outer.gap);
  await outer.place(page.getByTestId('layout-twelve-wrapper'), 3, 6);
  await inner.place(page.getByTestId('layout-twelve-inner').getByText('Grid'), 6, 6);

  // With the mode off, the same item classes set no margin, position or inset.
  await flowGrid.evaluate((element) => element.classList.remove('hielo-grid--twelve'));
  const placed = await flowGrid.locator(':scope > *').evaluateAll((children) =>
    children.map((child) => {
      const computed = getComputedStyle(child);
      return [computed.marginLeft, computed.position, computed.left].join(' ');
    }),
  );
  expect(placed, 'item classes still place items outside the mode').toEqual(
    Array(6).fill('0px static auto'),
  );
});

test('responsive twelve-column spans use their own nested RTL grid widths', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openPrimitives(page);
  const outer = page.getByTestId('layout-responsive-outer');
  const inner = page.getByTestId('layout-responsive-inner');
  const wrapper = page.getByTestId('layout-responsive-wrapper');
  const first = inner.getByRole('button', { name: 'Requests' });
  const second = inner.getByRole('button', { name: 'Errors' });
  const summary = outer.getByRole('button', { name: 'Traffic' });
  const details = outer.getByText('Latency', { exact: true });
  for (const [width, outerSpan, innerSpan, detailsSpan] of [
    [28, 12, 12, 12],
    [36, 8, 12, 8],
    [54, 7, 12, 9],
    [60, 7, 6, 9],
    [28, 12, 12, 12],
  ] as const) {
    await outer.evaluate((node, size) => {
      node.style.inlineSize = `${size}rem`;
    }, width);
    const tracks = await twelveTracks(outer);
    const region = await tracks.place(wrapper, 0, outerSpan);
    const sibling = await tracks.place(
      summary,
      outerSpan === 12 ? 0 : outerSpan,
      outerSpan === 12 ? 12 : 12 - outerSpan,
    );
    expect(sibling.y === region.y).toBe(outerSpan !== 12);
    await tracks.place(details, Math.min(6, 12 - detailsSpan), detailsSpan);
    const nested = await twelveTracks(inner);
    const a = await nested.place(first, 0, innerSpan);
    const b = await nested.place(second, innerSpan === 12 ? 0 : innerSpan, innerSpan);
    expect(a.y === b.y).toBe(innerSpan !== 12);
  }
  await first.focus();
  await pressTab(page);
  await expect(second).toBeFocused();
  await pressTab(page);
  await expect(summary).toBeFocused();
});

test('a wide table in a Grid scrolls in its own region, unclipped', async ({ page }) => {
  // Clipping on any layout element around the table, or a track widened by its content, would
  // hide the table's overflow or its focus ring instead of letting the table scroll.
  await openPrimitives(page);
  await setWidth(page, 16);
  const cell = page.getByTestId('layout-table-cell');
  const scroller = cell.getByRole('region', { name: 'Wide station table' });
  const sizes = await scroller.evaluate((element) => [element.scrollWidth, element.clientWidth]);
  expect(sizes[0]!, 'the table does not overflow its region').toBeGreaterThan(sizes[1]!);
  // Every element between the scroll region and the demo region, the Grids and the SpaceBetween
  // included, leaves both axes visible.
  const clipping = await scroller.evaluate((element) => {
    const found: string[] = [];
    for (let up = element.parentElement; up !== null; up = up.parentElement) {
      if (up.dataset['testid'] === 'layout-region') break;
      const style = getComputedStyle(up);
      if (style.overflowX !== 'visible' || style.overflowY !== 'visible') {
        found.push(`${up.className}: ${style.overflowX} ${style.overflowY}`);
      }
    }
    return found;
  });
  expect(clipping).toEqual([]);
  // Tab reaches the scroll region straight after the slider, and the arrow keys scroll it.
  await page.getByRole('slider', { name: 'Region width', exact: true }).focus();
  await pressTab(page);
  await expect(scroller, 'Tab does not reach the scroll region').toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => scroller.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  // A key the region cannot move by (it scrolls only sideways) stays the browser's, to scroll
  // the page.
  expect(
    await scroller.evaluate((element) => element.scrollHeight <= element.clientHeight),
    'the region also scrolls vertically',
  ).toBe(true);
  await page.evaluate(() => {
    window.addEventListener(
      'keydown',
      (event) => ((window as unknown as { taken?: boolean }).taken = event.defaultPrevented),
      { once: true },
    );
  });
  await page.keyboard.press('ArrowDown');
  expect(
    await page.evaluate(() => (window as unknown as { taken?: boolean }).taken),
    'the region took a key it cannot scroll by',
  ).toBe(false);
  const pageScroll = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(pageScroll, 'the page scrolls sideways').toBe(0);
  // Its focus ring is drawn outward, with a visible width.
  const ring = await scroller.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      style: style.outlineStyle,
      width: parseFloat(style.outlineWidth),
      offset: parseFloat(style.outlineOffset),
    };
  });
  expect(ring.style).not.toBe('none');
  expect(ring.width, 'the focus ring has no width').toBeGreaterThan(0);
  expect(ring.offset, 'the focus ring is drawn inward').toBeGreaterThanOrEqual(0);
});

// WebKit may never deliver a resize observer's first notification for a table already wider
// than its region (seen in 9 of 16 runs on macOS before the region measured itself), so the
// region must not depend on one: here no notification is ever delivered.
test('a table wider than its region joins the tab order without a resize notification', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });
  await openPrimitives(page);
  const scroller = page
    .getByTestId('layout-table-cell')
    .getByRole('region', { name: 'Wide station table' });
  expect(
    await scroller.evaluate((element) => element.scrollWidth > element.clientWidth),
    'the table no longer overflows its region',
  ).toBe(true);
  await expect(scroller).toHaveAttribute('tabindex', '0');
});

test("a Box display class sets its display, the default keeps the element's, hidden still hides and a later class wins", async ({
  page,
}, testInfo) => {
  await openPrimitives(page);
  const region = page.getByTestId('layout-region');
  const { wrong, control, nativeBox } = await region.evaluate((element) => {
    const cases: [string, string, boolean, string][] = [
      ['span', 'hielo-box hielo-box--display-block', false, 'block'],
      ['div', 'hielo-box hielo-box--display-inline', false, 'inline'],
      ['span', 'hielo-box hielo-box--display-inline-block', false, 'inline-block'],
      ['span', 'hielo-box hielo-box--display-none', false, 'none'],
      // One class of specificity: the later Grid rule wins on a shared element.
      ['div', 'hielo-box hielo-box--display-block hielo-grid', false, 'grid'],
      ['span', 'hielo-box', false, 'inline'],
      ['div', 'hielo-box', false, 'block'],
      ['span', 'hielo-box hielo-box--display-block', true, 'none'],
      ['div', 'hielo-box hielo-box--display-inline', true, 'none'],
      ['span', 'hielo-box hielo-box--display-inline-block', true, 'none'],
    ];
    const wrong = cases.flatMap(([tag, classes, hidden, expected]) => {
      const probe = document.createElement(tag);
      probe.className = classes;
      probe.hidden = hidden;
      element.append(probe);
      const actual = getComputedStyle(probe).display;
      probe.remove();
      const label = `<${tag}${hidden ? ' hidden' : ''} class="${classes}">`;
      return actual === expected ? [] : [`${label} display ${actual}, wanted ${expected}`];
    });

    const controlProbe = document.createElement('div');
    controlProbe.className = 'hielo-box';
    controlProbe.setAttribute('hidden', 'until-found');
    controlProbe.style.blockSize = '16px';
    const subjectProbe = controlProbe.cloneNode() as HTMLElement;
    subjectProbe.classList.add('hielo-box--display-none');
    element.append(controlProbe, subjectProbe);

    const controlStyle = getComputedStyle(controlProbe);
    const control = {
      display: controlStyle.display,
      contentVisibility: controlStyle.contentVisibility,
      height: controlProbe.getBoundingClientRect().height,
    };
    const nativeBox =
      control.contentVisibility === 'hidden' && control.display !== 'none' && control.height > 0;
    const subjectDisplay = getComputedStyle(subjectProbe).display;
    const subjectHeight = subjectProbe.getBoundingClientRect().height;
    if (nativeBox && (subjectDisplay !== control.display || subjectHeight === 0)) {
      wrong.push(
        `hidden=until-found subject display ${subjectDisplay}, height ${subjectHeight}; control display ${control.display}, height ${control.height}`,
      );
    }
    controlProbe.remove();
    subjectProbe.remove();
    return { wrong, control, nativeBox };
  });
  testInfo.annotations.push({
    type: 'native hidden=until-found',
    description: `${nativeBox ? 'covered' : 'unavailable'}: ${JSON.stringify(control)}`,
  });
  expect(wrong).toEqual([]);

  // The component path renders the class.
  await expect(page.getByTestId('layout-inline-block').locator('.hielo-box')).toHaveCSS(
    'display',
    'inline-block',
  );
});

test('Box typography composes with authored weights and native prose', async ({ page }) => {
  await openPrimitives(page);

  const sample = page.getByTestId('layout-box-typography');
  const boxHeading = sample.getByRole('heading', { level: 4, name: 'Latest sync' });
  const proseHeading = sample.getByRole('heading', { level: 4, name: 'Lifecycle' });
  await expect(boxHeading).toHaveCSS('font-size', await token(sample, '--hielo-font-size-3'));
  await expect(proseHeading).toHaveCSS('font-size', await token(sample, '--hielo-font-size-2'));
  await expect(boxHeading).toHaveCSS(
    'font-weight',
    await sample.evaluate((element) =>
      getComputedStyle(element).getPropertyValue('--hielo-font-weight-strong').trim(),
    ),
  );
  await expect(sample.getByText('All files are up to date.')).toHaveCSS('font-weight', '350');
  await expect(sample.getByText('Status', { exact: true })).toHaveCSS('font-weight', '750');
  await expect(sample.locator('strong')).toHaveText('on');

  // The styled headings and prose add no Tab stops between these existing controls.
  await page
    .getByTestId('layout-component-row')
    .getByRole('button', { name: 'Download', exact: true })
    .focus();
  await pressTab(page);
  await expect(
    page.getByTestId('layout-class-row').getByRole('button', { name: 'Upload', exact: true }),
  ).toBeFocused();
});

test('the plain-class row lays out exactly like the component row', async ({ page }) => {
  // The two paths render the same classes; offsets are compared relative to each row.
  await openPrimitives(page);
  const offsets = (testid: string) =>
    page.getByTestId(testid).evaluate((row) => {
      const origin = row.getBoundingClientRect();
      return [...row.children].map((child) => {
        const box = child.getBoundingClientRect();
        return [Math.round(box.left - origin.left), Math.round(box.top - origin.top)];
      });
    });
  const component = await offsets('layout-component-row');
  expect(component.length).toBe(3);
  expect(await offsets('layout-class-row')).toEqual(component);
});

// A row's computed layout, with its gap and bottom margin compared to the spacing step.
const rowLayout = (row: Locator) =>
  row.evaluate((element) => {
    const style = getComputedStyle(element);
    const probe = document.createElement('div');
    probe.style.width = 'var(--hielo-space-3)';
    element.append(probe);
    const step = getComputedStyle(probe).width;
    probe.remove();
    return {
      display: style.display,
      gap: style.columnGap === step,
      wrap: style.flexWrap,
      align: style.alignItems,
      bottom: style.marginBottom === step ? 'step' : style.marginBottom,
      justify: style.justifyContent,
    };
  });

// The toolbar, alert and footer rows moved to the layout classes; their computed layout must not
// change: the table's rows wrap, and the tree's stay on one line with a bottom margin.
test("the table's rows keep their spacing on the layout classes", async ({ page }) => {
  await page.goto('/#/table/remote');
  await expect(page.locator('tbody tr[data-row-key]').first()).toBeVisible();
  await page.getByRole('checkbox', { name: 'Fail requests' }).check();
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(page.locator('.hielo-table__alert')).toBeVisible();
  const row = { display: 'flex', gap: true, wrap: 'wrap', align: 'center', bottom: '0px' };
  for (const [selector, justify] of [
    ['.hielo-table__toolbar', 'normal'],
    ['.hielo-table__alert', 'normal'],
    ['.hielo-table__footer', 'space-between'],
  ]) {
    expect(await rowLayout(page.locator(selector!).first()), selector).toEqual({ ...row, justify });
  }
});

test("the tree's rows keep their spacing on the layout classes", async ({ page }) => {
  await page.goto('/#/locale');
  const folders = page.locator('section[aria-labelledby="locale-tree"]');
  await expect(folders.getByRole('treeitem').first()).toBeVisible();
  await page.getByRole('checkbox', { name: 'Fail requests' }).check();
  await folders.getByRole('searchbox').fill('a');
  await expect(folders.locator('.hielo-tree__alert')).toBeVisible();
  const row = { display: 'flex', gap: true, align: 'center', bottom: 'step', justify: 'normal' };
  // The toolbar wraps so the selection cue and menu can take a second line, as the table's does.
  for (const [selector, wrap] of [
    ['.hielo-tree__toolbar', 'wrap'],
    ['.hielo-tree__alert', 'nowrap'],
  ]) {
    expect(await rowLayout(folders.locator(selector!).first()), selector).toEqual({ ...row, wrap });
  }
});

test('the nested Grid example changes its span band without changing keyboard order in RTL', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1450, height: 950 });
  await page.goto('/#/primitives/layout');
  const outer = page.getByTestId('layout-responsive-outer');
  const label = (name: string) => outer.getByRole('button', { name, exact: true });
  const width = page.getByRole('slider', { name: 'Responsive grid width', exact: true });
  const arrangement = () =>
    outer.evaluate((grid) => {
      const targets = [...grid.querySelectorAll('button')].map((node) =>
        node.getBoundingClientRect(),
      );
      const [requests, errors, traffic] = targets;
      return {
        inside: targets.every(
          (box) =>
            box.left >= grid.getBoundingClientRect().left - 1 &&
            box.right <= grid.getBoundingClientRect().right + 1,
        ),
        nestedSideBySide: Math.abs(requests!.top - errors!.top) < 1,
        outerSideBySide: Math.abs(requests!.top - traffic!.top) < 1,
        trafficOnLeft: traffic!.left < requests!.left,
      };
    });
  const rtl = page.getByRole('checkbox', { name: 'Right-to-left grid', exact: true });
  await rtl.uncheck();
  await width.fill('28');
  await expect
    .poll(arrangement)
    .toMatchObject({ inside: true, nestedSideBySide: false, outerSideBySide: false });
  await width.fill('36');
  await expect
    .poll(arrangement)
    .toMatchObject({ inside: true, nestedSideBySide: false, outerSideBySide: true });
  await width.fill('60');
  await expect
    .poll(arrangement)
    .toEqual({ inside: true, nestedSideBySide: true, outerSideBySide: true, trafficOnLeft: false });
  await rtl.check();
  await expect
    .poll(arrangement)
    .toEqual({ inside: true, nestedSideBySide: true, outerSideBySide: true, trafficOnLeft: true });
  await label('Requests').focus();
  await pressTab(page);
  await expect(label('Errors')).toBeFocused();
  await pressTab(page);
  await expect(label('Traffic')).toBeFocused();
});
