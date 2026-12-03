// The component graphs in the freshly built manual: geometry at desktop and phone widths, links,
// tracing by hover, keyboard and touch, zoom and keys with the script, and the drawing and lists
// without it.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

const OVERVIEW = 'architecture/component_dependencies.html';
// Every chapter that carries a generated figure, found from the manual's source. A generated
// region can be empty (the roadmap once nothing is planned), so the figure itself is the test.
const SOURCE = fileURLToPath(new URL('../src/', import.meta.url));
const PAGES = readdirSync(SOURCE, { recursive: true })
  .filter((file) => file.endsWith('.md'))
  .filter((file) => readFileSync(`${SOURCE}${file}`, 'utf8').includes('<figure class="cg-figure"'))
  .map((file) => file.replace(/\.md$/, '.html'))
  .sort();
const WIDTHS = [
  [1280, 900],
  [320, 700],
];

/** Every figure's displayed drawing, measured in the page. */
function measure({ checkGeometry = true } = {}) {
  const body = parseFloat(getComputedStyle(document.body).fontSize);
  return [...document.querySelectorAll('.cg-figure')].map((figure) => {
    const drawings = [...figure.querySelectorAll('svg.cg-svg')];
    const shown = drawings.filter((svg) => getComputedStyle(svg).display !== 'none');
    const svg = shown[0];
    const rect = (node) => node.querySelector('.cg-box').getBoundingClientRect();
    const nodes = new Map(
      [...svg.querySelectorAll('.cg-node')].map((node) => [node.dataset.name, node]),
    );
    const problems = [];
    const frame = svg.getBoundingClientRect();
    if (checkGeometry) {
      // A point more than half a pixel inside a drawn box, rounded corners included: the generator
      // lets a route pass the corner of a public component's rounded box.
      // Each drawn box once: its centre, half sizes and corner radius on screen.
      const shapes = new Map(
        [...nodes].map(([name, node]) => {
          const box = node.querySelector('.cg-box');
          const b = rect(node);
          const r = (parseFloat(box.getAttribute('rx')) || 0) * (b.width / box.width.baseVal.value);
          return [
            name,
            {
              cx: (b.left + b.right) / 2,
              cy: (b.top + b.bottom) / 2,
              hw: b.width / 2,
              hh: b.height / 2,
              r,
            },
          ];
        }),
      );
      const inside = (point, name) => {
        const { cx, cy, hw, hh, r } = shapes.get(name);
        const qx = Math.abs(point.x - cx) - (hw - r);
        const qy = Math.abs(point.y - cy) - (hh - r);
        return (
          Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r < -0.5
        );
      };
      const within = (point, box, inflate) =>
        point.x > box.left - inflate &&
        point.x < box.right + inflate &&
        point.y > box.top - inflate &&
        point.y < box.bottom + inflate;
      for (const path of svg.querySelectorAll('.cg-edge')) {
        const name = `${path.dataset.from} -> ${path.dataset.to}`;
        const from = rect(nodes.get(path.dataset.from));
        const to = rect(nodes.get(path.dataset.to));
        const matrix = path.getScreenCTM();
        const length = path.getTotalLength();
        const at = (distance) => {
          const point = path.getPointAtLength(distance);
          return new DOMPoint(point.x, point.y).matrixTransform(matrix);
        };
        // The route as drawn, every 2 px along it.
        const points = [];
        for (let distance = 0; distance < length; distance += 2) {
          points.push(at(distance));
        }
        points.push(at(length));
        const [start, end] = [points[0], points.at(-1)];
        if (!within(start, from, 1.5) || !within(end, to, 1.5) || end.y <= start.y) {
          problems.push(`${name} does not run from its user down to its dependency`);
        }
        for (const [other] of nodes) {
          const unrelated = other !== path.dataset.from && other !== path.dataset.to;
          if (unrelated && points.some((point) => inside(point, other))) {
            problems.push(`${name} crosses ${other}`);
          }
        }
        if (points.some((point) => !within(point, frame, 0.5))) {
          problems.push(`${name} leaves the frame`);
        }
      }
    }
    for (const [name, node] of nodes) {
      const text = node.querySelector('.cg-name');
      const size = parseFloat(getComputedStyle(text).fontSize);
      if (size < body) {
        problems.push(`${name} is set at ${size}px, under the body's ${body}px`);
      }
      const box = rect(node);
      const bounds = text.getBoundingClientRect();
      if (
        bounds.left < box.left ||
        bounds.right > box.right ||
        bounds.top < box.top ||
        bounds.bottom > box.bottom
      ) {
        problems.push(`${name}'s label leaves its box`);
      }
    }
    if (checkGeometry) {
      // Boxes stay apart: every pair is separated across or down by at least SEPARATION px.
      const SEPARATION = 10;
      const boxes = [...nodes].map(([name, node]) => [name, rect(node)]);
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          const [[an, a], [bn, b]] = [boxes[i], boxes[j]];
          const across = Math.max(b.left - a.right, a.left - b.right);
          const down = Math.max(b.top - a.bottom, a.top - b.bottom);
          if (Math.max(across, down) < SEPARATION) {
            problems.push(`${an} and ${bn} are ${Math.max(across, down).toFixed(1)}px apart`);
          }
        }
      }
    }
    const viewport = figure.querySelector('.cg-viewport');
    return {
      key: figure.dataset.cgKey,
      shown: shown.length,
      hiddenFocusable: drawings
        .filter((drawing) => drawing !== svg)
        .some((drawing) => drawing.getClientRects().length > 0),
      overflow: viewport.scrollWidth > viewport.clientWidth + 1,
      problems,
    };
  });
}

test('the geometry checks visit every chapter with a figure', () => {
  expect(PAGES).toEqual(
    expect.arrayContaining([
      OVERVIEW,
      'architecture/internal_components.html',
      'foundations/button.html',
    ]),
  );
  expect(PAGES.length).toBeGreaterThan(20);
});

for (const [width, height] of WIDTHS) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const path of PAGES) {
      for (const font of ['web font', 'fallback font']) {
        test(`${path} (${font}): arrows run down around other boxes, boxes apart, labels at body size inside their boxes, nothing scrolls sideways`, async ({
          page,
          browserName,
        }) => {
          // Firefox spends much of the default timeout sampling the full graph's SVG paths.
          // Give the overview time under parallel load without changing the geometry checks.
          if (path === OVERVIEW && browserName === 'firefox') test.slow();
          if (font === 'fallback font') {
            // The face a reader gets when the manual's web font does not load.
            await page.route('**/fonts/**', (route) => route.abort());
          }
          await page.goto(path);
          // Ask for the face rather than waiting on whatever has started loading: Firefox can report
          // the fonts ready before the page has requested it. Blocked, the request fails.
          await page.evaluate(() => document.fonts.load('16px "Open Sans"').catch(() => []));
          await page.evaluate(() => document.fonts.ready);
          const loaded = () =>
            [...document.fonts].some(
              (face) => face.family.includes('Open Sans') && face.status === 'loaded',
            );
          if (font === 'web font') {
            // Firefox can still be finishing the face after both promises settle, and under load
            // it has been seen to report the face loaded and then not on the next read: wait for
            // it, let the font set settle again, and wait once more.
            await page.waitForFunction(loaded);
            await page.evaluate(() => document.fonts.ready);
            await page.waitForFunction(loaded);
          } else {
            expect(await page.evaluate(loaded)).toBe(false);
          }
          const figures = await page.evaluate(measure, { checkGeometry: font === 'web font' });
          expect(figures.length).toBeGreaterThan(0);
          for (const figure of figures) {
            expect(figure, figure.key).toMatchObject({
              shown: 1,
              hiddenFocusable: false,
              overflow: false,
              problems: [],
            });
          }
          const page_ = await page.evaluate(() => ({
            scroll: document.documentElement.scrollWidth,
            client: document.documentElement.clientWidth,
          }));
          expect(page_.scroll).toBeLessThanOrEqual(page_.client);
        });
      }
    }
  });
}

const figure = (page, key = 'full') => page.locator(`.cg-figure[data-cg-key="${key}"]`);
const shown = (page, key) => figure(page, key).locator('svg.cg-svg:visible');
const node = (page, name, key) => shown(page, key).locator(`.cg-node[data-name="${name}"]`);
// Playwright's Firefox cannot place an SVG link itself; act on the box inside it.
const box = (page, name, key) => node(page, name, key).locator('.cg-box');
const panel = (page, key) => figure(page, key).locator('.cg-panel');
// Within the viewport, allowing a pixel for an outline that Firefox counts and aligns without.
const inView = (locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return (
      box.top >= -1 &&
      box.bottom <= window.innerHeight + 1 &&
      box.left >= -1 &&
      box.right <= window.innerWidth + 1
    );
  });

/** What the displayed drawing of a figure marks, and how the unmarked rest is drawn. */
function marks(key, name) {
  const svg = [...document.querySelectorAll(`.cg-figure[data-cg-key="${key}"] svg.cg-svg`)].find(
    (drawing) => getComputedStyle(drawing).display !== 'none',
  );
  const names = (selector) =>
    [...svg.querySelectorAll(selector)].map((each) => each.dataset.name).sort();
  const wrong = [...svg.querySelectorAll('.cg-edge')].filter((edge) => {
    const into = edge.dataset.to === name;
    const out = edge.dataset.from === name;
    return edge.classList.contains('cg-in') !== into || edge.classList.contains('cg-out') !== out;
  });
  return {
    tracing: svg.classList.contains('cg-tracing'),
    self: names('.cg-self'),
    users: names('.cg-user'),
    uses: names('.cg-dep'),
    wrongEdges: wrong.map((edge) => `${edge.dataset.from} -> ${edge.dataset.to}`),
    // Unrelated nodes and edges stay visible but fainter.
    dimmed: [...svg.querySelectorAll('.cg-node:not(.cg-on), .cg-edge:not(.cg-on)')].every(
      (each) => {
        const opacity = Number(getComputedStyle(each).opacity);
        return opacity > 0 && opacity < 1;
      },
    ),
    // Users' edges are solid and dependencies' dashed, so the two differ without colour.
    lines: {
      users: [
        ...new Set(
          [...svg.querySelectorAll('.cg-edge.cg-in')].map((edge) =>
            getComputedStyle(edge).strokeDasharray === 'none' ? 'solid' : 'dashed',
          ),
        ),
      ],
      uses: [
        ...new Set(
          [...svg.querySelectorAll('.cg-edge.cg-out')].map((edge) =>
            getComputedStyle(edge).strokeDasharray === 'none' ? 'solid' : 'dashed',
          ),
        ),
      ],
    },
  };
}
const state = (page, name, key = 'full') => page.evaluate(([k, n]) => marks(k, n), [key, name]);
// The users and dependencies the drawing's arrows show for a component, so the counts follow the
// source instead of being restated here.
const drawn = (page, name, key = 'full') =>
  shown(page, key).evaluate((svg, n) => {
    const edges = [...svg.querySelectorAll('.cg-edge')];
    const ends = (side, other) =>
      new Set(edges.filter((edge) => edge.dataset[side] === n).map((edge) => edge.dataset[other]))
        .size;
    return [ends('to', 'from'), ends('from', 'to')];
  }, name);
const installMarks = (page) => page.addInitScript(`window.marks = ${marks.toString()}`);

test.describe('tracing at desktop width', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test.beforeEach(async ({ page }) => {
    await installMarks(page);
  });

  test('hovering over Button previews its users above and its dependency below, and dims the rest', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    await box(page, 'Button').hover();
    const s = await state(page, 'Button');
    expect(s).toMatchObject({
      tracing: true,
      self: ['Button'],
      uses: ['Spinner'],
      wrongEdges: [],
      dimmed: true,
      lines: { users: ['solid'], uses: ['dashed'] },
    });
    const [users] = await drawn(page, 'Button');
    expect(users).toBeGreaterThan(1);
    expect(s.users).toHaveLength(users);
    await expect(panel(page)).toBeHidden();
  });

  test('focusing each component marks exactly it, its users, its dependencies and their edges', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    const wrong = await shown(page).evaluate((svg) => {
      const problems = [];
      for (const node of svg.querySelectorAll('a.cg-node')) {
        const name = node.dataset.name;
        node.focus();
        // Expected from the drawn arrows, which the overview draws for every import.
        const edges = [...svg.querySelectorAll('.cg-edge')];
        const users = new Set(
          edges.filter((edge) => edge.dataset.to === name).map((edge) => edge.dataset.from),
        );
        const uses = new Set(
          edges.filter((edge) => edge.dataset.from === name).map((edge) => edge.dataset.to),
        );
        for (const edge of svg.querySelectorAll('.cg-edge')) {
          if (
            edge.classList.contains('cg-in') !== (edge.dataset.to === name) ||
            edge.classList.contains('cg-out') !== (edge.dataset.from === name)
          ) {
            problems.push(`${name}: ${edge.dataset.from} -> ${edge.dataset.to} marked wrongly`);
          }
        }
        for (const other of svg.querySelectorAll('.cg-node')) {
          const each = other.dataset.name;
          const role =
            each === name
              ? 'cg-self'
              : users.has(each)
                ? 'cg-user'
                : uses.has(each)
                  ? 'cg-dep'
                  : null;
          for (const kind of ['cg-self', 'cg-user', 'cg-dep']) {
            if (other.classList.contains(kind) !== (kind === role)) {
              problems.push(`${name}: ${each} marked wrongly`);
            }
          }
        }
      }
      return problems;
    });
    expect(wrong).toEqual([]);
  });

  test('a click on ResourceTable keeps its neighbourhood, and the panel lists it and opens its docs', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    await box(page, 'ResourceTable').click();
    await page.mouse.move(2, 2);
    const s = await state(page, 'ResourceTable');
    expect(s).toMatchObject({ tracing: true, self: ['ResourceTable'], users: [], wrongEdges: [] });
    expect(s.uses).toHaveLength(24);
    await expect(panel(page)).toContainText('Used by (0)');
    await expect(panel(page)).toContainText('Uses (24)');
    // Each relation links to its documentation.
    await panel(page).getByRole('link', { name: 'Button', exact: true }).click();
    await expect(page).toHaveURL(/foundations\/button\.html$/);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${OVERVIEW}$`));
    await box(page, 'ResourceTable').click();
    await panel(page).getByRole('link', { name: 'Open ResourceTable docs' }).click();
    await expect(page).toHaveURL(/table\/overview\.html/);
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${OVERVIEW}$`));
  });

  test('a preview over a selection gives way to the selection again, and Clear ends it', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    await box(page, 'ResourceTable').click();
    await box(page, 'Button').hover();
    expect((await state(page, 'Button')).self).toEqual(['Button']);
    await page.mouse.move(2, 2);
    expect((await state(page, 'ResourceTable')).self).toEqual(['ResourceTable']);
    await expect(panel(page)).toContainText('ResourceTable');
    await panel(page).getByRole('button', { name: 'Clear the selection' }).click();
    await expect(panel(page)).toBeHidden();
    await page.locator('h1').first().click();
    expect((await state(page, '')).tracing).toBe(false);
  });

  test('a preview stays with the pointer when focus moves away, and with focus when the pointer leaves', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    await box(page, 'ResourceTable').click();
    // Focusing Menu scrolls it into view, which can bring another node under a resting pointer.
    await page.mouse.move(0, 0);
    await node(page, 'Menu').focus();
    expect((await state(page, 'Menu')).self).toEqual(['Menu']);
    await box(page, 'Button').hover();
    expect((await state(page, 'Button')).self).toEqual(['Button']);
    // Focus moves without scrolling, so the pointer stays where it is.
    const fit = figure(page).locator('.cg-toolbar').getByRole('button', { name: 'Fit' });
    const still = (locator) =>
      locator.evaluate((element) => element.focus({ preventScroll: true }));
    await still(fit);
    expect((await state(page, 'Button')).self).toEqual(['Button']);
    await still(node(page, 'Menu'));
    await page.mouse.move(2, 2);
    expect((await state(page, 'Menu')).self).toEqual(['Menu']);
    await still(fit);
    expect((await state(page, 'ResourceTable')).self).toEqual(['ResourceTable']);
  });

  test('printed after zooming in, the drawing fits the column at its own size', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    const toolbar = figure(page).locator('.cg-toolbar');
    for (let i = 0; i < 4; i += 1) {
      await toolbar.getByRole('button', { name: 'Zoom in' }).click();
    }
    await page.emulateMedia({ media: 'print' });
    const sizes = await figure(page).evaluate((element) => {
      const svg = [...element.querySelectorAll('svg.cg-svg')].find(
        (each) => getComputedStyle(each).display !== 'none',
      );
      return {
        drawing: svg.getBoundingClientRect().width,
        own: svg.viewBox.baseVal.width,
        column: element.getBoundingClientRect().width,
        clipped: getComputedStyle(element.querySelector('.cg-viewport')).overflowX !== 'visible',
      };
    });
    expect(sizes.clipped).toBe(false);
    expect(sizes.drawing).toBeLessThanOrEqual(Math.min(sizes.own, sizes.column) + 0.5);
  });

  test('from the keyboard: Tab to a component, Enter selects it and moves to the panel, Escape returns', async ({
    page,
    browserName,
  }) => {
    await page.goto(OVERVIEW);
    await figure(page).locator('.cg-viewport').focus();
    // Safari reaches links with Option-Tab.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
    const name = await page.evaluate(
      () => document.activeElement.closest('.cg-node')?.dataset.name,
    );
    expect(name).toBeTruthy();
    await expect(page.locator(':focus')).toHaveAttribute('aria-describedby', /^cg-hint-/);
    expect((await state(page, name)).self).toEqual([name]);
    await page.keyboard.press('Enter');
    await expect(page.locator(':focus')).toHaveClass(/cg-panel-title/);
    await expect(panel(page)).toContainText(name);
    expect(page.url()).toMatch(new RegExp(`${OVERVIEW}$`));
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    expect(await page.evaluate(() => document.activeElement.dataset.name)).toBe(name);
  });

  test('a click on empty canvas clears; a modified click keeps the link and the selection', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    await box(page, 'Menu').click();
    await expect(panel(page)).toBeVisible();
    await shown(page).click({ position: { x: 2, y: 2 } });
    await expect(panel(page)).toBeHidden();
    await box(page, 'Menu').click();
    const prevented = page.evaluate(
      () =>
        new Promise((resolve) => {
          document.addEventListener(
            'click',
            (event) => {
              resolve(event.defaultPrevented);
              event.preventDefault();
            },
            { once: true },
          );
        }),
    );
    await box(page, 'Popover').click({ modifiers: ['ControlOrMeta'] });
    expect(await prevented).toBe(false);
    await expect(panel(page)).toContainText('Menu');
  });

  test("a neighbour on a component's own page lists all its relations, not only those drawn", async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    // Expected from the overview's arrows, which it draws for every import, not from the
    // relation lists the panel reads.
    const complete = await shown(page).evaluate((svg) => {
      const edges = [...svg.querySelectorAll('.cg-edge')];
      return {
        users: edges
          .filter((edge) => edge.dataset.to === 'Dialog')
          .map((edge) => edge.dataset.from),
        uses: edges.filter((edge) => edge.dataset.from === 'Dialog').map((edge) => edge.dataset.to),
      };
    });
    expect(complete.users.length + complete.uses.length).toBeGreaterThan(2);
    await page.goto('foundations/button.html');
    await box(page, 'Dialog', 'Button').click();
    const lists = panel(page, 'Button');
    await expect(lists).toContainText(`Used by (${complete.users.length})`);
    await expect(lists).toContainText(`Uses (${complete.uses.length})`);
    for (const each of [...complete.users, ...complete.uses]) {
      await expect(lists.locator('li', { hasText: new RegExp(`^${each}$`) })).toHaveCount(1);
    }
  });

  test('a component given focus is scrolled into view', async ({ page }) => {
    await page.goto(OVERVIEW);
    const spinner = node(page, 'Spinner');
    expect(await inView(spinner)).toBe(false);
    await spinner.focus();
    await expect.poll(() => inView(spinner)).toBe(true);
  });

  test('Fit, zoom and 100% resize the drawing', async ({ page }) => {
    await page.goto(OVERVIEW);
    const svg = shown(page);
    const base = await svg.evaluate((element) => element.viewBox.baseVal.width);
    const toolbar = figure(page).locator('.cg-toolbar');
    await toolbar.getByRole('button', { name: 'Zoom in' }).click();
    await expect(svg).toHaveCSS('width', `${base * 1.25}px`);
    await toolbar.getByRole('button', { name: 'Fit' }).click();
    const fitted = await svg.evaluate((element) => element.getBoundingClientRect().width);
    const room = await figure(page)
      .locator('.cg-viewport')
      .evaluate((element) => element.clientWidth);
    expect(fitted).toBeLessThanOrEqual(room + 0.5);
    await toolbar.getByRole('button', { name: 'Actual size' }).click();
    await expect(svg).toHaveCSS('width', `${base}px`);
  });

  test('arrow keys pan the focused drawing and still turn the chapter elsewhere', async ({
    page,
  }) => {
    await page.goto(OVERVIEW);
    const viewport = figure(page).locator('.cg-viewport');
    await figure(page).locator('.cg-toolbar').getByRole('button', { name: 'Zoom in' }).click();
    await viewport.focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    await page.keyboard.press('+');
    await page.keyboard.press('0');
    expect(page.url()).toMatch(new RegExp(`${OVERVIEW}$`));
    await viewport.evaluate((element) => element.blur());
    await page.keyboard.press('ArrowRight');
    await expect(page).toHaveURL(/architecture\/internal_components\.html$/);
  });
});

test.describe('tracing by touch at 320 px', () => {
  // Firefox has no mobile emulation; it still gets a touch screen.
  test.use({
    viewport: { width: 320, height: 700 },
    hasTouch: true,
    isMobile: async ({ browserName }, use) => use(browserName !== 'firefox'),
  });
  test.beforeEach(async ({ page }) => {
    await installMarks(page);
  });

  for (const name of ['Button', 'ResourceTable']) {
    test(`a tap on ${name} selects it, and its panel is in view without scrolling`, async ({
      page,
    }) => {
      await page.goto(OVERVIEW);
      await box(page, name).scrollIntoViewIfNeeded();
      const scrolled = await page.evaluate(() => window.scrollY);
      await box(page, name).tap();
      const s = await state(page, name);
      expect(s).toMatchObject({ tracing: true, self: [name], wrongEdges: [] });
      expect([s.users.length, s.uses.length]).toEqual(await drawn(page, name));
      expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
      expect(await inView(panel(page).locator('.cg-panel-title'))).toBe(true);
      // Open docs is on screen and is what a tap at its centre would reach, not clipped by the
      // panel's own scroll box.
      const open = panel(page).getByRole('link', { name: `Open ${name} docs` });
      expect(await inView(open)).toBe(true);
      expect(
        await open.evaluate((element) => {
          const box = element.getBoundingClientRect();
          return element.contains(
            document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
          );
        }),
      ).toBe(true);
      expect(page.url()).toMatch(new RegExp(`${OVERVIEW}$`));
    });
  }

  test('touch still scrolls the page over the drawing', async ({ page, browserName }) => {
    await page.goto(OVERVIEW);
    const action = await figure(page)
      .locator('.cg-viewport')
      .evaluate((element) => getComputedStyle(element).touchAction);
    expect(action).toBe('auto');
    // Only Chromium can synthesize a real swipe; elsewhere the touch-action above is the check.
    if (browserName === 'chromium') {
      const area = await figure(page).locator('.cg-viewport').boundingBox();
      const before = await page.evaluate(() => window.scrollY);
      const session = await page.context().newCDPSession(page);
      await session.send('Input.synthesizeScrollGesture', {
        x: Math.round(area.x + area.width / 2),
        y: 500,
        yDistance: -300,
        gestureSourceType: 'touch',
      });
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before + 100);
    }
  });

  test('Fit shows the whole graph on a phone', async ({ page }) => {
    await page.goto(OVERVIEW);
    await figure(page).locator('.cg-toolbar').getByRole('button', { name: 'Fit' }).click();
    const size = await shown(page).evaluate((element) => element.getBoundingClientRect());
    const room = await figure(page)
      .locator('.cg-viewport')
      .evaluate((element) => element.clientWidth);
    expect(size.width).toBeLessThanOrEqual(room + 0.5);
    expect(size.height).toBeLessThanOrEqual(700 * 0.85 + 0.5);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the drawings, their links and the lists remain, with no toolbar', async ({ page }) => {
    await page.goto(OVERVIEW);
    await expect(page.locator('.cg-toolbar')).toHaveCount(0);
    const full = page.locator('.cg-figure[data-cg-key="full"] svg.cg-svg:visible');
    await expect(full.locator('a.cg-node')).toHaveCount(106);
    await expect(page.locator('li:has(> strong > a[href$="/button.html"])')).toContainText(
      'uses Spinner; used by',
    );
    await page.goto('foundations/button.html');
    await expect(page.locator('li', { hasText: 'Uses:' }).first()).toContainText('Spinner');
    await page
      .locator('.cg-figure svg.cg-svg:visible a.cg-node[data-name="Spinner"] .cg-box')
      .click();
    await expect(page).toHaveURL(/foundations\/spinner\.html$/);
  });
});
