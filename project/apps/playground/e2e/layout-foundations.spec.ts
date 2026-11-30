import { expect, test, type Page } from '@playwright/test';

import { openPrimitives, pressTab } from './fixtures';

// ColumnLayout, Container, Header, ContentLayout and Divider in a real browser: the columns
// reflow from the region's width without overflowing it, and the page exposes its heading levels
// and its separator. The example is on the primitives page.

const region = (page: Page) => page.getByTestId('foundations-region');

async function setWidth(page: Page, rem: number) {
  await page.getByRole('slider', { name: 'Page width', exact: true }).fill(String(rem));
  await expect(region(page)).toHaveCSS('width', `${rem * 16}px`);
}

// The number of columns each path's six settings occupy: their distinct left edges.
const columns = (page: Page) =>
  region(page)
    .locator('.hielo-column-layout')
    .evaluateAll((layouts) =>
      layouts.map(
        (layout) =>
          new Set(
            [...layout.children]
              .filter((child) => !child.classList.contains('hielo-column-layout__divider'))
              .map((child) => Math.round(child.getBoundingClientRect().left)),
          ).size,
      ),
    );

test('ColumnLayout drops columns as its region narrows, never overflowing it', async ({ page }) => {
  // An off-by-a-pixel track minimum would wrap the fourth column early or overflow the region.
  await openPrimitives(page);
  for (const [rem, expected] of [
    [52, 4],
    [24, 2],
    [16, 1],
  ] as const) {
    await setWidth(page, rem);
    expect(await columns(page), `columns at ${rem}rem`).toEqual([expected, expected]);
    const overflow = await region(page).evaluate((element) =>
      [element, ...element.querySelectorAll('.hielo-column-layout')]
        .filter((node) => node.scrollWidth > node.clientWidth)
        .map((node) => node.className),
    );
    expect(overflow, `overflow at ${rem}rem`).toEqual([]);
  }
});

test('ColumnLayout paints dividers only between occupied cells in each row', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Exercises native Grid gap decoration paint.');
  await openPrimitives(page);
  const layouts = region(page).locator('.hielo-column-layout');
  await expect(layouts).toHaveCount(2);

  // This color is exclusive to the decoration within these screenshots.
  await layouts.evaluateAll((elements) => {
    for (const element of elements) {
      if (element instanceof HTMLElement) {
        element.style.backgroundColor = 'white';
        element.style.setProperty('--hielo-color-border-control', '#ff00ff');
      }
    }
  });

  for (const direction of ['ltr', 'rtl'] as const) {
    await region(page).evaluate((element, dir) => element.setAttribute('dir', dir), direction);

    for (const [width, expectedRows] of [
      [52, [4, 2]],
      [24, [2, 2, 2]],
      [16, [1, 1, 1, 1, 1, 1]],
    ] as const) {
      await setWidth(page, width);

      for (const layout of await layouts.all()) {
        const rows = await layout.evaluate((element) => {
          const outer = element.getBoundingClientRect();
          const rows = new Map<number, DOMRect[]>();
          for (const child of element.children) {
            const cell = child.getBoundingClientRect();
            const top = Math.round(cell.top);
            const row = rows.get(top);
            if (row) {
              row.push(cell);
            } else {
              rows.set(top, [cell]);
            }
          }

          return [...rows.values()].map((cells) => {
            cells.sort((left, right) => left.left - right.left);
            const first = cells[0]!;
            return {
              count: cells.length,
              y: Math.floor((first.top + first.bottom) / 2 - outer.top),
              gutters: cells.slice(1).map((cell, at) => {
                return (cells[at]!.right + cell.left) / 2 - outer.left;
              }),
            };
          });
        });
        expect(
          rows.map((row) => row.count),
          `${direction}, ${width} rem`,
        ).toEqual(expectedRows);

        const png = await layout.screenshot({ scale: 'css' });
        const painted = await page.evaluate(
          async ({ png, scanlines }) => {
            const image = new Image();
            image.src = `data:image/png;base64,${png}`;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;
            const context = canvas.getContext('2d');
            if (!context) {
              throw new Error('Could not read divider screenshot pixels');
            }
            context.drawImage(image, 0, 0);

            return scanlines.map((y) => {
              const { data } = context.getImageData(0, y, canvas.width, 1);
              const starts: number[] = [];
              let previousPixelPainted = false;
              for (let x = 0; x < canvas.width; x++) {
                const at = 4 * x;
                const pixelPainted = data[at]! > 215 && data[at + 2]! > 215 && data[at + 1]! < 190;
                if (pixelPainted && !previousPixelPainted) {
                  starts.push(x);
                }
                previousPixelPainted = pixelPainted;
              }
              return starts;
            });
          },
          { png: png.toString('base64'), scanlines: rows.map((row) => row.y) },
        );

        // The full scan also rejects a line at the outside edge or in an unused gutter.
        for (const [index, { gutters }] of rows.entries()) {
          const actual = painted[index]!;
          const label = `${direction}, ${width} rem, row ${index + 1}`;
          expect(actual, label).toHaveLength(gutters.length);
          for (const [position, gutter] of gutters.entries()) {
            expect(Math.abs(actual[position]! - gutter), label).toBeLessThanOrEqual(2);
          }
        }
      }
    }
  }
});

test('the headings keep their levels and the divider is a separator', async ({ page }) => {
  // Native semantics the server tests read as markup; here the browser exposes them.
  await openPrimitives(page);
  for (const testid of ['foundations-components', 'foundations-classes']) {
    const part = page.getByTestId(testid);
    await expect(part.getByRole('heading', { level: 4, name: 'Station settings' })).toHaveCount(1);
    await expect(part.getByRole('heading', { level: 5, name: 'General' })).toHaveCount(1);
    await expect(part.getByRole('separator'), `${testid} has no separator`).toHaveCount(1);
  }
  await expect(region(page).getByRole('heading', { level: 3 })).toHaveText([
    'With the components',
    'With the classes',
  ]);
});

test('editorial columns preserve readable prose and link order as their region narrows', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 800 });
  await openPrimitives(page);
  const editorial = page.getByTestId('foundations-editorial');
  const headings = editorial.getByRole('heading', { level: 4 });
  const paragraphs = editorial.locator('p');
  const firstLink = editorial.getByRole('link', { name: 'Browse readings' });
  const secondLink = editorial.getByRole('link', { name: 'Open the archive' });

  await expect(headings).toHaveText(['Review readings', 'Find archived files']);
  await expect(firstLink).toHaveAttribute('href', '#/table');
  await expect(secondLink).toHaveAttribute('href', '#/files');

  await setWidth(page, 52);
  const wideFirst = (await headings.nth(0).boundingBox())!;
  const wideSecond = (await headings.nth(1).boundingBox())!;
  const wideProse = (await paragraphs.first().boundingBox())!;
  expect(wideSecond.y).toBe(wideFirst.y);
  expect(wideSecond.x).toBeGreaterThan(wideFirst.x + wideFirst.width);

  await setWidth(page, 16);
  const narrowFirst = (await headings.nth(0).boundingBox())!;
  const narrowSecond = (await headings.nth(1).boundingBox())!;
  const narrowProse = (await paragraphs.first().boundingBox())!;
  expect(narrowSecond.x).toBe(narrowFirst.x);
  expect(narrowSecond.y).toBeGreaterThan(narrowProse.y + narrowProse.height);
  expect(narrowProse.height).toBeGreaterThan(wideProse.height);
  expect(
    await editorial.evaluate((layout) =>
      [layout, ...layout.children].every((item) => item.scrollWidth <= item.clientWidth),
    ),
  ).toBe(true);

  await firstLink.focus();
  await pressTab(page);
  await expect(secondLink).toBeFocused();
  await pressTab(page, { shift: true });
  await expect(firstLink).toBeFocused();
});

test('a vertical divider separates and spans a centered row', async ({ page }) => {
  await openPrimitives(page);
  const row = page.getByTestId('foundations-divider-row');
  const divider = row.getByRole('separator');
  await expect(divider).toHaveAttribute('aria-orientation', 'vertical');
  await expect(divider).toHaveCSS('border-inline-start-width', '1px');
  await expect(divider).toHaveCSS('border-block-start-width', '0px');
  const bounds = await row.boundingBox();
  const rule = await divider.boundingBox();
  expect(bounds).not.toBeNull();
  expect(rule).not.toBeNull();
  expect(rule!.height).toBe(bounds!.height);
  expect(rule!.width).toBe(1);
});

test('Container can flush each region while preserving media inset and gaps', async ({ page }) => {
  await openPrimitives(page);
  const container = page.getByTestId('foundations-container-padding');
  const measure = () =>
    container.evaluate((element) => {
      // Firefox reports fractional edges with float error, so a flush edge can measure a
      // hair below zero; adding zero turns the -0 that rounding leaves into 0.
      const round = (value: number) => Math.round(value) + 0;
      const outer = element.getBoundingClientRect();
      const children = [...element.children].map((child) => child.getBoundingClientRect());
      return {
        insets: children.map(({ left, right }) => [
          round(left - outer.left),
          round(outer.right - right),
        ]),
        gaps: children.slice(1).map((child, at) => round(child.top - children[at]!.bottom)),
        blockStart: round(children[0]!.top - outer.top),
        blockEnd: round(outer.bottom - children.at(-1)!.bottom),
      };
    });

  for (const [viewport, width] of [
    [1000, 52],
    [360, 16],
  ] as const) {
    await page.setViewportSize({ width: viewport, height: 800 });
    await setWidth(page, width);
    const normal = await measure();
    expect(normal.insets).toHaveLength(4);
    const inset = normal.insets[0]!;
    expect(inset[0]).toBeGreaterThan(0);
    expect(normal.insets).toEqual([inset, inset, inset, inset]);
    expect(normal.gaps.every((gap) => gap > 0)).toBe(true);
    expect(normal.blockStart).toBeGreaterThan(0);
    expect(normal.blockEnd).toBeGreaterThan(0);
    for (const [name, at] of [
      ['Flush header', 1],
      ['Flush content', 2],
      ['Flush footer', 3],
    ] as const) {
      const toggle = page.getByRole('checkbox', { name });
      await toggle.check();
      const flushed = await measure();
      expect(flushed.insets, `${name} at ${viewport}px`).toEqual(
        normal.insets.map((value, index) => (index === at ? [0, 0] : value)),
      );
      expect(flushed.gaps).toEqual(normal.gaps);
      expect(flushed.blockStart).toBe(normal.blockStart);
      expect(flushed.blockEnd).toBe(at === 3 ? 0 : normal.blockEnd);
      await toggle.uncheck();
    }
  }
});

test('Container places side media in a full-bleed column at the width it is given', async ({
  page,
}) => {
  // The picture is taller than the header, content and footer, so the body row takes the extra
  // height and the footer still meets the bottom edge. Edges compare within a pixel because
  // Firefox lays out in 2^-16 px.
  await openPrimitives(page);
  const container = page.getByTestId('foundations-container-side');
  const measure = () =>
    container.evaluate((element) => {
      const outer = element.getBoundingClientRect();
      const [media, ...regions] = [...element.children].map((child) =>
        child.getBoundingClientRect(),
      );
      const image = element.querySelector('img')!.getBoundingClientRect();
      const text = element.querySelector('.hielo-container__body > p')!.getBoundingClientRect();
      const heading = element
        .querySelector('.hielo-container__header > *')!
        .getBoundingClientRect();
      return { outer, media: media!, regions, image, text, heading };
    });
  const near = (actual: number, expected: number, what: string) =>
    expect(Math.abs(actual - expected), `${what}: ${actual} vs ${expected}`).toBeLessThanOrEqual(1);
  const width = page.getByRole('textbox', { name: 'Side media width' });

  for (const [viewport, rem] of [
    [1000, 52],
    [360, 16],
  ] as const) {
    await page.setViewportSize({ width: viewport, height: 800 });
    await setWidth(page, rem);
    for (const [text, share] of [
      ['', 0.33],
      ['40%', 0.4],
      ['wide', 0.33],
      ['-1rem', 0],
      ['8rem', undefined],
      ['calc(', 0.33],
      ['95%', 0.95],
    ] as const) {
      await width.fill(text);
      // The client may end the attribute with a semicolon; the server does not.
      const rows = '--_hielo-container-rows: auto minmax\\(0, 1fr\\) auto;';
      const declared =
        text === '' || text === 'calc('
          ? rows
          : `${rows} --_hielo-container-media-width: ${text.replace(/[()%]/g, '\\$&')};?`;
      await expect(container).toHaveAttribute('style', new RegExp(`^${declared}$`));
      const { outer, media, regions, image, text: content, heading } = await measure();
      const inset = regions[0]!.left - media.right;
      // The column never grows past the width that leaves the seam and end gutters inside.
      const expected = Math.min(
        share === undefined ? 128 : outer.width * share,
        outer.width - 2 * inset,
      );
      const at = `${text || 'default'} at ${viewport}px`;
      near(media.width, expected, `media width, ${at}`);
      near(media.left, outer.left, `media start edge, ${at}`);
      near(media.top, outer.top, `media top edge, ${at}`);
      near(media.bottom, outer.bottom, `media bottom edge, ${at}`);
      if (share !== 0) {
        near(image.width, media.width, `image width, ${at}`);
        near(image.height, media.height, `image height, ${at}`);
      }
      expect(inset, `seam inset, ${at}`).toBeGreaterThan(0);
      for (const region of regions) {
        near(region.left - media.right, inset, `region start inset, ${at}`);
        near(outer.right - region.right, inset, `region end inset, ${at}`);
      }
      near(regions[0]!.top - outer.top, inset, `block-start inset, ${at}`);
      near(outer.bottom - regions[2]!.bottom, inset, `block-end inset, ${at}`);
      if (viewport === 1000 && share) {
        // The picture drives the height here: the body row, not the header or footer, stretched.
        expect(regions[1]!.height, `stretched body, ${at}`).toBeGreaterThan(content.height + 40);
        near(regions[0]!.height, heading.height, `unstretched header, ${at}`);
      }
    }
  }

  await page.setViewportSize({ width: 1000, height: 800 });
  await setWidth(page, 52);
  await width.fill('');
  const base = await measure();
  const inset = base.regions[0]!.left - base.media.right;
  const gaps = (rects: DOMRect[]) => rects.slice(1).map((rect, at) => rect.top - rects[at]!.bottom);
  for (const [name, at] of [
    ['Flush header', 0],
    ['Flush content', 1],
    ['Flush footer', 2],
  ] as const) {
    const toggle = page.getByRole('checkbox', { name });
    await toggle.check();
    const { outer, media, regions } = await measure();
    const flushed = regions[at]!;
    near(flushed.left, media.right, `${name} meets the media`);
    near(flushed.right, outer.right, `${name} meets the end edge`);
    if (at === 0) near(flushed.top, outer.top, `${name} meets the top edge`);
    if (at === 2) near(flushed.bottom, outer.bottom, `${name} meets the bottom edge`);
    gaps(regions).forEach((gap, index) => near(gap, gaps(base.regions)[index]!, `${name} gaps`));
    near(media.bottom, outer.bottom, `${name} media bottom`);
    await toggle.uncheck();
  }
  expect(inset).toBeGreaterThan(0);

  // Right to left: the media column moves to the right edge and the regions to its left.
  await width.fill('8rem');
  await page.getByRole('checkbox', { name: 'Right to left' }).check();
  await expect(container).toHaveAttribute('dir', 'rtl');
  const rtl = await measure();
  near(rtl.media.right, rtl.outer.right, 'right-to-left media at the right edge');
  near(rtl.media.width, 128, 'right-to-left media width');
  for (const region of rtl.regions) {
    near(rtl.media.left - region.right, inset, 'right-to-left seam inset');
    near(region.left - rtl.outer.left, inset, 'right-to-left end inset');
  }
});

test('a stylesheet-only side Container nested in another keeps its own rows', async ({ page }) => {
  // The outer Container has only content, so its inline row template has one track; the inner
  // one, written with the classes alone, must still span its media over all three regions.
  await openPrimitives(page);
  const inner = await page.evaluate(() => {
    const host = document.createElement('div');
    host.innerHTML = `<div class="hielo-container hielo-container--media-side" style="--_hielo-container-rows: minmax(0, 1fr);">
      <div class="hielo-container__media"></div>
      <div class="hielo-container__body">
        <div class="hielo-container hielo-container--media-side" data-nested>
          <div class="hielo-container__media"></div>
          <div class="hielo-container__header">Header</div>
          <div class="hielo-container__body">Content</div>
          <div class="hielo-container__footer">Footer</div>
        </div>
      </div>
    </div>`;
    document.body.append(host);
    const root = host.querySelector('[data-nested]')!;
    const [media, ...regions] = [...root.children].map((child) => child.getBoundingClientRect());
    return {
      outer: root.getBoundingClientRect(),
      media: media!,
      tops: regions.map((region) => region.top),
      footerBottom: regions[2]!.bottom,
    };
  });
  expect(
    Math.abs(inner.media.bottom - inner.outer.bottom),
    'nested media bottom against its container',
  ).toBeLessThanOrEqual(1);
  expect(inner.tops[1]).toBeGreaterThan(inner.tops[0]!);
  expect(inner.tops[2]).toBeGreaterThan(inner.tops[1]!);
  expect(inner.footerBottom).toBeLessThan(inner.outer.bottom);
});

test('a fitted Container with side media scrolls only its flush content', async ({ page }) => {
  await openPrimitives(page);
  const box = page.getByTestId('foundations-container-fitted-box');
  const container = page.getByTestId('foundations-container-fitted');
  const body = container.locator('.hielo-container__body');
  const rects = () =>
    container.evaluate((element) => {
      const of = (selector: string) => element.querySelector(selector)!.getBoundingClientRect();
      return {
        outer: element.getBoundingClientRect(),
        media: of('.hielo-container__media'),
        header: of('.hielo-container__header'),
        body: of('.hielo-container__body'),
        footer: of('.hielo-container__footer'),
        overflow: element.scrollHeight - element.clientHeight,
      };
    });
  const before = await rects();
  const boxHeight = (await box.boundingBox())!.height;
  expect(Math.abs(before.outer.height - boxHeight)).toBeLessThanOrEqual(1);
  expect(before.overflow, 'fitted container overflow').toBeLessThanOrEqual(0);
  expect(Math.abs(before.media.top - before.outer.top)).toBeLessThanOrEqual(1);
  expect(Math.abs(before.media.bottom - before.outer.bottom)).toBeLessThanOrEqual(1);
  // Flush content meets the media seam and the end edge.
  expect(Math.abs(before.body.left - before.media.right)).toBeLessThanOrEqual(1);
  expect(Math.abs(before.body.right - before.outer.right)).toBeLessThanOrEqual(1);

  await body.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(20);
  const after = await rects();
  for (const part of ['outer', 'media', 'header', 'footer'] as const) {
    expect(after[part].top, `${part} stays put`).toBeCloseTo(before[part].top, 0);
    expect(after[part].bottom, `${part} stays put`).toBeCloseTo(before[part].bottom, 0);
  }
});

test('fitted side media stacks with panel width and keeps the body and footer reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  await openPrimitives(page);
  const container = page.getByTestId('foundations-container-fitted');
  const media = container.locator('.hielo-container__media');
  const header = container.getByRole('heading', { name: 'Rack activity' });
  const body = container.locator('.hielo-container__body');
  const footer = container.getByRole('button', { name: 'Export activity' });

  await setWidth(page, 32);
  await expect(container).toHaveCSS('display', 'grid');
  await setWidth(page, 20);
  await expect(container).toHaveCSS('display', 'flex');

  const [outerBox, mediaBox, headerBox, bodyBox, footerBox] = await Promise.all(
    [container, media, header, body, footer].map((part) => part.boundingBox()),
  );
  expect(mediaBox!.y + mediaBox!.height).toBeLessThan(headerBox!.y);
  expect(mediaBox!.height).toBeGreaterThan(0);
  expect(headerBox!.y + headerBox!.height).toBeLessThan(bodyBox!.y);
  expect(bodyBox!.height).toBeGreaterThan(0);
  expect(bodyBox!.y + bodyBox!.height).toBeLessThan(footerBox!.y);
  expect(footerBox!.y + footerBox!.height).toBeLessThanOrEqual(outerBox!.y + outerBox!.height);

  await body.focus();
  await expect(body).toBeFocused();
  await page.keyboard.press('End');
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(20);
  await pressTab(page);
  await expect(footer).toBeFocused();
  const [scrolledOuter, scrolledFooter] = await Promise.all([
    container.boundingBox(),
    footer.boundingBox(),
  ]);
  expect(scrolledFooter!.y - scrolledOuter!.y).toBeCloseTo(footerBox!.y - outerBox!.y, 0);

  const preview = page.getByTestId('foundations-container-preview');
  await expect(preview).toHaveCSS('display', 'flex');
  await expect(preview.locator('[tabindex]')).toHaveCount(0);
  const [previewBox, previewFooter] = await Promise.all([
    preview.boundingBox(),
    preview.locator('.hielo-container__footer').boundingBox(),
  ]);
  const inset = await preview.evaluate((element) =>
    parseFloat(getComputedStyle(element).paddingBlockEnd),
  );
  expect(previewFooter!.y + previewFooter!.height + inset).toBeCloseTo(
    previewBox!.y + previewBox!.height,
    0,
  );

  await setWidth(page, 52);
  await expect(container).toHaveCSS('display', 'grid');
});

test('a fitted side Container without content keeps its given regions at the edges', async ({
  page,
}) => {
  await openPrimitives(page);
  const preview = page.getByTestId('foundations-container-preview');
  const controls = page.getByTestId('foundations-preview-controls');
  const showHeader = controls.getByRole('checkbox', { name: 'Show preview header' });
  const showFooter = controls.getByRole('checkbox', { name: 'Show preview footer' });
  const flushHeader = page.getByRole('checkbox', { name: 'Flush header' });
  const flushFooter = page.getByRole('checkbox', { name: 'Flush footer' });

  for (const [label, header, footer, flush, tight] of [
    ['both', true, true, false, false],
    ['flush header only', true, false, true, false],
    ['flush footer only', false, true, true, false],
    ['media only', false, false, false, false],
    ['minimum height', true, true, false, true],
  ] as const) {
    await test.step(label, async () => {
      await showHeader.setChecked(header);
      await showFooter.setChecked(footer);
      await flushHeader.setChecked(header && flush);
      await flushFooter.setChecked(footer && flush);
      await expect(preview.locator(':scope > *')).toHaveCount(1 + Number(header) + Number(footer));
      await expect(preview.locator(':scope > .hielo-container__body, [tabindex]')).toHaveCount(0);

      const layout = await preview.evaluate((root, tight) => {
        const parent = root.parentElement!;
        const style = getComputedStyle(root);
        const inset = parseFloat(style.paddingBlockStart);
        const gap = parseFloat(style.rowGap);
        const heading = root.querySelector(':scope > .hielo-container__header');
        const actions = root.querySelector(':scope > .hielo-container__footer');
        const contentHeight = (region: Element) =>
          region.firstElementChild!.getBoundingClientRect().height;
        if (tight) {
          parent.style.blockSize = `${Math.ceil(contentHeight(heading!) + contentHeight(actions!) + 2 * inset + gap)}px`;
        }
        root.scrollIntoView({ block: 'center' });
        const outer = root.getBoundingClientRect();
        const media = root.querySelector(':scope > .hielo-container__media')!;
        const picture = media.firstElementChild!;
        const mediaRect = media.getBoundingClientRect();
        const clippingPoint = document.elementFromPoint(mediaRect.left + 2, mediaRect.bottom + 2);
        function fixedRegion(region: Element | null) {
          if (!region) return null;
          return {
            rect: region.getBoundingClientRect(),
            intrinsicHeight: contentHeight(region),
          };
        }
        return {
          outer,
          parentHeight: parent.getBoundingClientRect().height,
          media: mediaRect,
          pictureBottom: picture.getBoundingClientRect().bottom,
          clippingPointInViewport: clippingPoint !== null,
          clippingPointHitsMedia: media.contains(clippingPoint),
          mediaOverflow: getComputedStyle(media).overflowY,
          overflow: root.scrollHeight - root.clientHeight,
          inset,
          gap,
          header: fixedRegion(heading),
          footer: fixedRegion(actions),
        };
      }, tight);
      expect(layout.outer.height).toBeCloseTo(layout.parentHeight, 0);
      expect(layout.media.left).toBeCloseTo(layout.outer.left, 0);
      expect(layout.media.width).toBeCloseTo(96, 0);
      expect(layout.media.top).toBeCloseTo(layout.outer.top, 0);
      expect(layout.media.bottom).toBeCloseTo(layout.outer.bottom, 0);
      expect(layout.pictureBottom).toBeGreaterThan(layout.media.bottom + 2);
      expect(layout.clippingPointInViewport).toBe(true);
      expect(layout.clippingPointHitsMedia, 'the image is clipped below the media edge').toBe(
        false,
      );
      expect(layout.mediaOverflow).toBe('hidden');
      expect(layout.overflow).toBeLessThanOrEqual(0);
      expect(Boolean(layout.header)).toBe(header);
      expect(Boolean(layout.footer)).toBe(footer);

      if (layout.header) {
        expect(layout.header.rect.height, 'header fits its own height').toBeCloseTo(
          layout.header.intrinsicHeight,
          0,
        );
        expect(layout.header.rect.top).toBeCloseTo(
          layout.outer.top + (flush ? 0 : layout.inset),
          0,
        );
      }
      if (layout.footer) {
        expect(layout.footer.rect.height, 'footer fits its own height').toBeCloseTo(
          layout.footer.intrinsicHeight,
          0,
        );
        expect(layout.footer.rect.bottom).toBeCloseTo(
          layout.outer.bottom - (flush ? 0 : layout.inset),
          0,
        );
      }
      if (layout.header && layout.footer) {
        const spaceBetween = layout.footer.rect.top - layout.header.rect.bottom;
        expect(layout.gap).toBeGreaterThan(0);
        expect(spaceBetween).toBeGreaterThanOrEqual(layout.gap);
        if (tight) expect(spaceBetween - layout.gap).toBeLessThan(1);
      }

      await showFooter.focus();
      await pressTab(page);
      if (footer) {
        await expect(preview.getByRole('button', { name: 'Open site' })).toBeFocused();
        await pressTab(page);
      }
      await expect(showFooter).not.toBeFocused();
      await expect(preview.locator(':focus, :scope:focus')).toHaveCount(0);
    });
  }
});

test('ContentLayout centers all five regions and keeps their gaps across the width cap', async ({
  page,
}) => {
  await openPrimitives(page);
  const layout = page.getByTestId('foundations-placement');
  for (const width of [52, 18]) {
    await setWidth(page, width);
    const geometry = await layout.evaluate((element) => {
      function boundsOf(region: Element) {
        const { left, right, top, width, bottom } = region.getBoundingClientRect();
        return { left, right, top, width, bottom };
      }
      const fixture = element.parentElement!;
      const fixtureStyle = getComputedStyle(fixture);
      const fixtureBounds = boundsOf(fixture);
      return {
        fixtureId: fixture.dataset.testid,
        contentLeft:
          fixtureBounds.left +
          parseFloat(fixtureStyle.borderLeftWidth) +
          parseFloat(fixtureStyle.paddingLeft),
        contentRight:
          fixtureBounds.right -
          parseFloat(fixtureStyle.borderRightWidth) -
          parseFloat(fixtureStyle.paddingRight),
        bounds: boundsOf(element),
        rowGap: parseFloat(getComputedStyle(element).rowGap),
        regions: [...element.children].map((child) => ({
          name: child.className,
          ...boundsOf(child),
        })),
      };
    });
    const { fixtureId, contentLeft, contentRight, bounds, rowGap, regions } = geometry;
    expect(fixtureId).toBe('foundations-region');
    const availableWidth = contentRight - contentLeft;
    expect(availableWidth).toBeCloseTo(width * 16);
    const cap = 30 * 16;
    if (width === 52) expect(availableWidth).toBeGreaterThan(cap);
    else expect(availableWidth).toBeLessThan(cap);
    expect(bounds.left).toBeCloseTo(contentLeft);
    expect(bounds.right).toBeCloseTo(contentRight);
    expect(bounds.width).toBeCloseTo(availableWidth);
    expect(rowGap).toBeGreaterThan(0);
    expect(regions.map(({ name }) => name)).toEqual(
      ['notifications', 'breadcrumbs', 'header', 'secondary-header', 'body'].map(
        (name) => `hielo-content-layout__${name}`,
      ),
    );
    const regionWidth = Math.min(availableWidth, cap);
    const inset = (availableWidth - regionWidth) / 2;
    for (const [index, area] of regions.entries()) {
      expect(area.width, `${area.name} spans the shared track`).toBeCloseTo(regionWidth);
      expect(area.left - contentLeft).toBeCloseTo(inset);
      expect(contentRight - area.right).toBeCloseTo(inset);
      if (index > 0) expect(area.top - regions[index - 1]!.bottom).toBeCloseTo(rowGap);
    }
  }
  await expect(layout.getByRole('navigation', { name: 'Station path' })).toBeVisible();
  const secondary = layout.locator(':scope > .hielo-content-layout__secondary-header');
  await expect(secondary.getByRole('heading', { level: 5 })).toBeVisible();

  const omitted = page.getByTestId('foundations-components');
  const omission = await omitted.evaluate((element) => {
    const [header, body] = element.children;
    return {
      regions: [...element.children].map((child) => child.className),
      gap: body!.getBoundingClientRect().top - header!.getBoundingClientRect().bottom,
      rowGap: parseFloat(getComputedStyle(element).rowGap),
    };
  });
  expect(omission.regions).toEqual(['hielo-content-layout__header', 'hielo-content-layout__body']);
  expect(omission.gap).toBeCloseTo(omission.rowGap);
});

test('ContentLayout inset gutters fit and keep the width cap', async ({ page }) => {
  await openPrimitives(page);
  const inset = page.getByRole('checkbox', { name: 'Inset page content', exact: true });
  const layout = page.getByTestId('foundations-placement');
  const geometry = () =>
    layout.evaluate((element) => {
      const root = element.getBoundingClientRect();
      return {
        width: root.width,
        overflows: element.scrollWidth > element.clientWidth,
        regions: [...element.children].map((region) => {
          const { left, right, width } = region.getBoundingClientRect();
          return { width, left: left - root.left, right: root.right - right };
        }),
      };
    });

  await setWidth(page, 18);
  await expect(inset).not.toBeChecked();
  const edge = await geometry();
  for (const region of edge.regions) {
    expect(region.left).toBeCloseTo(0);
    expect(region.right).toBeCloseTo(0);
  }

  await inset.focus();
  await inset.press('Space');
  await expect(inset).toBeChecked();
  await expect(inset).toBeFocused();
  const narrow = await geometry();
  expect(narrow.overflows).toBe(false);
  expect(narrow.width).toBeCloseTo(edge.width);
  for (const region of narrow.regions) {
    expect(region.left).toBeGreaterThan(0);
    expect(region.left).toBeCloseTo(region.right);
    expect(region.left).toBeCloseTo(narrow.regions[0]!.left);
  }

  await setWidth(page, 52);
  const wide = await geometry();
  expect(wide.overflows).toBe(false);
  for (const region of wide.regions) {
    expect(region.width).toBeCloseTo(30 * 16);
    expect(region.left).toBeCloseTo(region.right);
  }
});

test('ContentLayout overlap paints behind the narrow body and can be switched off', async ({
  page,
}) => {
  await openPrimitives(page);
  await setWidth(page, 18);
  const layout = page.getByTestId('foundations-placement');
  const toggle = page.getByRole('checkbox', { name: 'Overlap header and content', exact: true });
  const inset = page.getByRole('checkbox', { name: 'Inset page content', exact: true });
  const breadcrumb = layout.getByRole('link', { name: 'Storage' });
  const geometry = () =>
    layout.evaluate((element) => {
      const body = element.querySelector(':scope > .hielo-content-layout__body')!;
      const header = element.querySelector(':scope > .hielo-content-layout__header')!;
      const band = getComputedStyle(body, '::before');
      const style = getComputedStyle(element);
      const origin = element.getBoundingClientRect();
      return {
        regions: [...element.children].map((region) => {
          const { x, y, width, height } = region.getBoundingClientRect();
          return [x - origin.x, y - origin.y, width, height];
        }),
        rowGap: parseFloat(style.rowGap),
        depth: parseFloat(style.getPropertyValue('--hielo-space-3')),
        bodyHeight: body.getBoundingClientRect().height,
        headerSurface: getComputedStyle(header).backgroundColor,
        band: {
          content: band.content,
          start: parseFloat(band.insetBlockStart),
          size: parseFloat(band.blockSize),
          color: band.backgroundColor,
          zIndex: band.zIndex,
          pointerEvents: band.pointerEvents,
        },
      };
    });

  const off = await geometry();
  expect(off.band.content).toBe('none');
  await toggle.check();
  const on = await geometry();
  // No region moves: Firefox's two layouts differ by about a ten-thousandth of a pixel.
  const expectSameRegions = (regions: number[][]) => {
    expect(regions.length).toBe(off.regions.length);
    regions.flat().forEach((edge, index) => {
      expect(edge).toBeCloseTo(off.regions.flat()[index]!, 2);
    });
  };
  expectSameRegions(on.regions);
  expect(on.band.start).toBeCloseTo(-on.rowGap);
  expect(on.band.size).toBeCloseTo(on.rowGap + Math.min(on.depth, on.bodyHeight));
  expect(on.band.size).toBeGreaterThan(on.rowGap);
  expect(on.band.color).toBe(on.headerSurface);
  expect(on.band.color).not.toBe(off.headerSurface);
  expect(on.band.zIndex).toBe('-1');
  expect(on.band.pointerEvents).toBe('none');
  await expect(layout.getByText('Scheduled storage maintenance', { exact: true })).toBeVisible();
  await toggle.focus();
  await pressTab(page);
  await expect(inset).toBeFocused();
  await pressTab(page);
  await expect(breadcrumb).toBeFocused();

  await toggle.uncheck();
  await expect(layout).not.toHaveClass(/hielo-content-layout--overlap/);
  const restored = await geometry();
  expect(restored.band.content).toBe('none');
  expectSameRegions(restored.regions);
});

test('a Header font-size step follows the tenant tokens and keeps the heading level', async ({
  page,
}) => {
  // The step must reach the heading through the tokens, not a size of its own or the tag's.
  await openPrimitives(page);
  const header = page.getByTestId('foundations-heading-size');
  await header.evaluate((root) => {
    root.style.setProperty('--hielo-font-size-3', '29px');
    root.style.setProperty('--hielo-font-weight-strong', '725');
  });
  const heading = header.getByRole('heading', { level: 5, name: 'Monthly totals' });
  await expect(heading).toHaveCSS('font-size', '29px');
  await expect(heading).toHaveCSS('font-weight', '725');
});

test('only a pinned Header compacts its title without shifting layout or focus', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'The Chromium development witness exercises scroll state.');
  await openPrimitives(page);
  const scrollport = page.getByTestId('foundations-sticky');
  const header = page.getByTestId('foundations-activity-header');
  const heading = header.getByRole('heading', { name: 'Activity', level: 4, exact: true });
  const archive = page.getByTestId('foundations-sticky-nested');
  const archivedHeading = archive.getByRole('heading', { name: 'Archived', level: 5, exact: true });

  const geometry = () =>
    header.evaluate((root) => {
      const port = root.parentElement!;
      const title = root.querySelector('h4')!;
      const edge = port.getBoundingClientRect().top + port.clientTop;
      return {
        gap: root.getBoundingClientRect().top - edge,
        layoutHeight: root.getBoundingClientRect().height,
        followingTop: root.nextElementSibling!.getBoundingClientRect().top - edge + port.scrollTop,
        paintedHeight: title.getBoundingClientRect().height,
      };
    });

  const scroll = (top: number) =>
    scrollport.evaluate((port, value) => (port.scrollTop = value), top);
  expect(await scroll(0)).toBe(0);
  const atRest = await geometry();
  expect(atRest.gap).toBeGreaterThan(8);
  await expect(heading).toHaveCSS('scale', 'none');

  await scrollport.focus();
  await page.keyboard.press('Tab');
  await expect(archive).toBeFocused();

  expect(await scroll(120)).toBeGreaterThan(100);
  await expect(heading).toHaveCSS('scale', '0.9');
  const pinned = await geometry();
  expect(Math.abs(pinned.gap - 8)).toBeLessThan(1);
  expect(pinned.paintedHeight / atRest.paintedHeight).toBeCloseTo(0.9, 2);
  expect(pinned.layoutHeight).toBe(atRest.layoutHeight);
  expect(Math.abs(pinned.followingTop - atRest.followingTop)).toBeLessThan(1);
  await expect(archive).toBeFocused();
  await expect(archivedHeading).toHaveCSS('scale', 'none');

  expect(await scroll(0)).toBe(0);
  await expect(heading).toHaveCSS('scale', 'none');
  await expect(archive).toBeFocused();
});

test('a sticky Header holds its offset in its own scrollport, nested or not', async ({ page }) => {
  // The offset resolves through CSS (calc and rem) from the nearest scrollport's block start.
  // The archive Header sits inside the offset Header yet keeps 0, a non-length or injected
  // offset falls back to 0, and turning sticky off removes the offset. Firefox reports layout
  // in 2^-16 px, so the edges compare within a pixel.
  await openPrimitives(page);
  const activity = page.getByTestId('foundations-activity-header');
  const gap = (port: string, header: string) =>
    page.evaluate(
      ([portId, headerId]) => {
        const root = document.querySelector(`[data-testid="${portId}"]`);
        const head = document.querySelector(`[data-testid="${headerId}"]`);
        if (!root || !head) throw new Error(`missing ${portId} or ${headerId}`);
        const edge = root.getBoundingClientRect().top + root.clientTop;
        return head.getBoundingClientRect().top - edge;
      },
      [port, header],
    );
  const scroll = (testid: string, top: number) =>
    page.getByTestId(testid).evaluate((port, value) => {
      port.scrollTop = value;
      return port.scrollTop;
    }, top);
  const offsetAfter = async (text: string) => {
    await page.getByRole('textbox', { name: 'Activity offset' }).fill(text);
    await expect(activity).toHaveAttribute('data-testid', 'foundations-activity-header');
    return gap('foundations-sticky', 'foundations-activity-header');
  };

  expect(await scroll('foundations-sticky', 120)).toBeGreaterThan(100);
  const held = await gap('foundations-sticky', 'foundations-activity-header');
  expect(Math.abs(held - 8), 'Activity left its 8px offset').toBeLessThan(1);

  expect(await scroll('foundations-sticky-nested', 50)).toBeGreaterThan(30);
  const archived = await gap('foundations-sticky-nested', 'foundations-archived-header');
  expect(Math.abs(archived), 'Archived inherited an offset').toBeLessThan(1);

  const nonsense = await offsetAfter('nonsense');
  expect(Math.abs(nonsense), 'a non-length offset did not fall back to 0').toBeLessThan(1);
  const injected = await offsetAfter('0; position: static');
  expect(Math.abs(injected), 'an injected offset moved the Header').toBeLessThan(1);
  await expect(activity, 'an injected declaration took effect').toHaveCSS('position', 'sticky');
  const rem = await offsetAfter('1rem');
  expect(Math.abs(rem - 16), 'Activity did not follow its updated offset').toBeLessThan(1);

  const offsetInput = page.getByRole('textbox', { name: 'Activity offset' });
  await offsetInput.fill('calc(');
  await expect
    .poll(() =>
      activity.evaluate((root) => root.style.getPropertyValue('--_hielo-header-sticky-offset')),
    )
    .toBe('');
  await expect(activity, 'an unterminated offset did not fall back to 0').toHaveCSS(
    'inset-block-start',
    '0px',
  );
  await expect(activity, 'an unterminated offset broke sticky positioning').toHaveCSS(
    'position',
    'sticky',
  );
  const unterminated = await gap('foundations-sticky', 'foundations-activity-header');
  expect(Math.abs(unterminated), 'an unterminated offset moved the Header').toBeLessThan(1);

  await offsetInput.fill('calc(0.5rem + (2px + 4px))');
  await expect(activity, 'Activity did not recover to a nested calc offset').toHaveCSS(
    'inset-block-start',
    '14px',
  );
  const recovered = await gap('foundations-sticky', 'foundations-activity-header');
  expect(Math.abs(recovered - 14), 'Activity did not stick at its recovered offset').toBeLessThan(
    1,
  );

  await offsetInput.fill('var(--hielo-space-4)');
  await expect
    .poll(() =>
      activity.evaluate((root) =>
        root.style.getPropertyValue('--_hielo-header-sticky-offset').trim(),
      ),
    )
    .toBe('var(--hielo-space-4)');
  await expect
    .poll(() => activity.evaluate((root) => parseFloat(getComputedStyle(root).insetBlockStart)))
    .not.toBe(14);
  const resolved = await activity.evaluate((root) =>
    parseFloat(getComputedStyle(root).insetBlockStart),
  );
  expect(resolved, 'custom-property offset did not resolve to a positive length').toBeGreaterThan(
    0,
  );
  const tokenized = await gap('foundations-sticky', 'foundations-activity-header');
  expect(
    Math.abs(tokenized - resolved),
    'Activity did not stick at its custom-property offset',
  ).toBeLessThan(1);

  await page.getByRole('checkbox', { name: 'Sticky activity header' }).uncheck();
  await expect(activity, 'Activity stayed sticky').toHaveCSS('position', 'static');
  const leftover = await activity.evaluate((root) =>
    root.style.getPropertyValue('--_hielo-header-sticky-offset'),
  );
  expect(leftover, 'the offset outlived sticky').toBe('');

  // A Header that is not sticky keeps the page's flow.
  await expect(page.getByTestId('foundations-heading-size')).toHaveCSS('position', 'static');
});
