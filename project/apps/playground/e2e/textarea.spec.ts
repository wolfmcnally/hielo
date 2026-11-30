import { expect, test } from '@playwright/test';

// Textarea's resize contract on the form example: Notes keeps the default draggable height,
// while Station policy is fixed at its six rows.

test('a fixed textarea keeps its rows height and the default stays vertically resizable', async ({
  page,
}) => {
  await page.goto('/#/primitives/forms');
  const section = page.locator('#example-forms');
  const notes = section.locator('textarea[name="notes"]');
  const policy = section.locator('textarea[name="policy"]');

  const resize = (element: HTMLElement) => getComputedStyle(element).resize;
  expect(await notes.evaluate(resize), 'notes resize').toBe('vertical');
  expect(await policy.evaluate(resize), 'policy resize').toBe('none');

  // Fixed changes nothing but the handle: a resizable six-row twin beside it is as tall.
  const [fixed, twin] = await policy.evaluate((element) => {
    const copy = element.cloneNode() as HTMLTextAreaElement;
    copy.classList.remove('hielo-textarea--fixed');
    copy.removeAttribute('name');
    copy.rows = 6;
    element.after(copy);
    const measured = [element, copy].map((each) => each.getBoundingClientRect().height);
    copy.remove();
    return measured;
  });
  // Firefox lays out in units of 2^-16 px, so equal heights may differ in the last bits.
  expect(Math.abs(fixed! - twin!), `fixed ${fixed} vs twin ${twin}`).toBeLessThan(0.5);
});

// Summary resizes both ways from its cols width; a sideways drag never takes it past its field.
test('a two-axis textarea starts at its cols width and drags wider only up to its field', async ({
  page,
}) => {
  await page.goto('/#/primitives/forms');
  const summary = page.locator('#example-forms textarea[name="summary"]');
  await summary.scrollIntoViewIfNeeded();
  const measure = (target = summary) =>
    target.evaluate((element) => ({
      resize: getComputedStyle(element).resize,
      box: element.getBoundingClientRect().toJSON() as DOMRect,
      field: element.parentElement!.getBoundingClientRect().toJSON() as DOMRect,
    }));
  // A real pointer drag of the handle at the bottom inline-end corner, to a point in the viewport.
  const drag = async (toX: number, toY: number, target = summary) => {
    const { box } = await measure(target);
    await page.mouse.move(box.right - 3, box.bottom - 3);
    await page.mouse.down();
    await page.mouse.move(toX, toY, { steps: 10 });
    await page.mouse.up();
    return measure(target);
  };

  const start = await measure();
  expect(start.resize, 'summary resize').toBe('both');
  expect(start.box.width, 'starting width').toBeLessThan(start.field.width / 2);

  // Past the field's edge: as wide as the field and no wider, and taller.
  const wide = await drag(page.viewportSize()!.width - 1, start.box.bottom + 60);
  // Firefox lays out in units of 2^-16 px, so a width at the field's edge may differ in the last bits.
  expect(wide.box.width, 'width dragged wider').toBeGreaterThan(start.box.width + 100);
  expect(
    Math.abs(wide.box.width - wide.field.width),
    `width ${wide.box.width} dragged past the field ${wide.field.width}`,
  ).toBeLessThan(0.5);
  expect(wide.box.height, 'height dragged down').toBeGreaterThan(start.box.height + 30);

  // Back inside the field: the width follows the pointer.
  const back = await drag(start.box.right + 100, wide.box.bottom);
  expect(back.box.width, 'width dragged back').toBeGreaterThan(start.box.width);
  expect(back.box.width, 'width dragged back').toBeLessThan(back.field.width - 100);

  // A dragged width stays when the mode changes to vertical, still capped by a narrower field.
  const kept = await summary.evaluate((element) => {
    const field = element.parentElement!;
    element.classList.remove('hielo-textarea--both');
    const vertical = {
      resize: getComputedStyle(element).resize,
      width: element.getBoundingClientRect().width,
    };
    field.style.width = '120px';
    const narrow = element.getBoundingClientRect().width;
    const overflow = field.scrollWidth - field.clientWidth;
    field.style.width = '';
    element.classList.add('hielo-textarea--both');
    return { ...vertical, narrow, overflow };
  });
  expect(kept.resize, 'switched resize').toBe('vertical');
  expect(kept.width, 'kept width after the switch').toBeLessThan(back.field.width - 100);
  expect(kept.narrow, 'kept width in a 120px field').toBe(120);
  expect(kept.overflow, 'kept width field overflow').toBeLessThanOrEqual(0);

  // A fresh control takes its width from cols, and a field narrower than that caps it.
  const fresh = await summary.evaluate((element) => {
    const copy = element.cloneNode() as HTMLTextAreaElement;
    copy.removeAttribute('style');
    copy.removeAttribute('name');
    element.after(copy);
    const twenty = copy.getBoundingClientRect().width;
    copy.cols = 40;
    const forty = copy.getBoundingClientRect().width;
    const field = element.parentElement!;
    field.style.width = '120px';
    const narrow = copy.getBoundingClientRect().width;
    const overflow = field.scrollWidth - field.clientWidth;
    field.style.width = '';
    copy.remove();
    return { twenty, forty, narrow, overflow };
  });
  expect(fresh.twenty, 'fresh width').toBe(start.box.width);
  expect(fresh.forty, 'forty-column width').toBeGreaterThan(fresh.twenty * 1.5);
  expect(fresh.narrow, 'fresh width in a 120px field').toBe(120);
  expect(fresh.overflow, 'field overflow').toBeLessThanOrEqual(0);

  // Horizontal resizes the width only.
  const horizontal = page.locator('#example-forms textarea[name="horizontal"]');
  await summary.evaluate((element) => {
    element.parentElement!.style.width = '';
    const copy = element.cloneNode() as HTMLTextAreaElement;
    copy.classList.replace('hielo-textarea--both', 'hielo-textarea--horizontal');
    copy.removeAttribute('style');
    copy.name = 'horizontal';
    element.after(copy);
  });
  const sideways = await measure(horizontal);
  expect(sideways.resize, 'horizontal resize').toBe('horizontal');
  const dragged = await drag(sideways.box.right + 100, sideways.box.bottom + 60, horizontal);
  expect(dragged.box.width, 'horizontal width dragged').toBeGreaterThan(sideways.box.width + 50);
  expect(
    Math.abs(dragged.box.height - sideways.box.height),
    `horizontal height ${dragged.box.height} vs ${sideways.box.height}`,
  ).toBeLessThan(0.5);
});
