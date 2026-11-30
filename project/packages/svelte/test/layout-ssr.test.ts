import { readFileSync } from 'node:fs';

import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import {
  boxClass,
  gridClass,
  gridItemClass,
  spaceBetweenClass,
  type FontSize,
  type GridColumns,
  type GridShift,
  type Margin,
  type Padding,
  type SpaceSize,
} from '../src/lib/layout/classes.js';
import LayoutProbe from './LayoutProbe.svelte';

// The layout components on the server: one element each, the caller's attributes kept, and the
// stylesheet, the class builders and the manual's plain-HTML examples naming the same classes.

const html = (props: Parameters<typeof render<typeof LayoutProbe>>[1]) =>
  render(LayoutProbe, props)
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><');
const project = new URL('../../../', import.meta.url);

// The phase's scales: the six density spacing steps and the three font-size tokens.
const SPACE_SIZES: SpaceSize[] = [1, 2, 3, 4, 5, 6];
const FONT_SIZES: FontSize[] = [1, 2, 3];

// Every class a builder can emit, over every value of every prop.
function emitted(): Set<string> {
  const names = new Set<string>();
  const add = (classes: string) =>
    classes
      .split(' ')
      .filter(Boolean)
      .forEach((name) => names.add(name));
  for (const direction of ['vertical', 'horizontal'] as const) {
    for (const size of SPACE_SIZES) {
      for (const align of [undefined, 'start', 'center', 'end'] as const) {
        add(spaceBetweenClass({ direction, size, align }));
      }
    }
  }
  for (const size of SPACE_SIZES) {
    add(gridClass({ size, twelveColumns: true }));
    add(gridClass({ size, gap: 'none' }));
    const axes: Padding[] = [size, { block: size }, { inline: size }];
    const margins: Margin[] = [...axes, { inlineStart: size }];
    axes.forEach((padding) => add(boxClass({ padding })));
    margins.forEach((margin) => add(boxClass({ margin })));
  }
  for (let n = 1; n <= 12; n++) {
    add(
      gridItemClass({
        span: 1,
        offset: n as GridShift,
        push: n as GridShift,
        pull: n as GridShift,
      }),
    );
    add(gridItemClass({ span: n as GridColumns }));
    add(gridItemClass({ span: { medium: n as GridColumns, wide: n as GridColumns } }));
  }
  FONT_SIZES.forEach((fontSize) => add(boxClass({ fontSize })));
  for (const fontWeight of ['normal', 'strong'] as const) {
    add(boxClass({ fontWeight }));
  }
  add(boxClass({ color: 'secondary' }));
  for (const textAlign of ['start', 'center', 'end'] as const) {
    add(boxClass({ textAlign }));
  }
  for (const display of ['block', 'inline', 'inline-block', 'none'] as const) {
    add(boxClass({ display }));
  }
  for (const float of ['start', 'end'] as const) {
    add(boxClass({ float }));
  }
  return names;
}

describe('the layout components on the server', () => {
  it('space their children with no element around each', () => {
    // A wrapper per child would stop a child growing or pushing its siblings, and would make a
    // list's items invalid children.
    expect(html({ props: { probe: 'div' } })).toBe(
      '<div class="hielo-space-between hielo-space-between--horizontal hielo-space-between--size-2"><span>a</span><span>b</span><span>c</span></div>',
    );
    expect(html({ props: { probe: 'ul' } })).toBe(
      '<ul class="hielo-space-between"><li>a</li><li>b</li></ul>',
    );
    expect(html({ props: { probe: 'dl' } })).toBe(
      '<dl class="hielo-space-between"><dt>Region</dt><dd>eu-north-1</dd></dl>',
    );
  });

  it('render Box as the element asked for, with no landmark, and refuse a landmark', () => {
    expect(html({ props: { probe: 'box', element: 'h3' } })).toBe(
      '<h3 role="note" class="hielo-box hielo-box--padding-block-2 hielo-box--margin-inline-start-3">text</h3>',
    );
    // The server renders when the body is read.
    expect(
      // @ts-expect-error a JavaScript caller can pass any element
      () => render(LayoutProbe, { props: { probe: 'box', element: 'section' } }).body,
    ).toThrow(/Box cannot render <section>/);
  });

  it.each(['normal', 'strong'] as const)('applies the requested Box weight %s', (fontWeight) => {
    const body = html({ props: { probe: 'box', element: 'h3', fontWeight } });
    expect(body).toContain(`hielo-box--font-weight-${fontWeight}`);
    expect(body).not.toContain('fontWeight=');
  });

  it.each(['start', 'end'] as const)('applies the requested Box float %s', (float) => {
    expect(html({ props: { probe: 'box', element: 'h3', float } })).toBe(
      `<h3 role="note" class="hielo-box hielo-box--padding-block-2 hielo-box--margin-inline-start-3 hielo-box--float-${float}">text</h3>`,
    );
  });

  it('render a flush Grid with no gap step and no stray attribute', () => {
    // A size class beside the no-gap class, or the prop left as an attribute, means Grid did not
    // hand the gap to its class builder.
    expect(html({ props: { probe: 'flush' } })).toBe(
      '<div class="hielo-grid hielo-grid--no-gap">x</div>',
    );
    // An explicit normal gap is the omitted one, size step included.
    expect(gridClass({ size: 6, gap: 'normal' })).toBe(gridClass({ size: 6 }));
    expect(gridClass({ size: 6 })).toBe('hielo-grid hielo-grid--size-6');
  });

  it('render a twelve-column Grid with its gap step and no stray attribute', () => {
    // Without the mode class the items would sit in auto-fit columns; the prop left as an
    // attribute means Grid did not hand it to its class builder.
    expect(html({ props: { probe: 'twelve' } })).toBe(
      '<div class="hielo-grid hielo-grid--twelve hielo-grid--size-2">x</div>',
    );
    expect(gridClass({ twelveColumns: true, gap: 'none' })).toBe(
      'hielo-grid hielo-grid--twelve hielo-grid--no-gap',
    );
  });

  it('place a twelve-column item only by values that fit in twelve columns', () => {
    // An offset that pushes the item past the twelfth column would wrap it alone onto a row of
    // its own, and an out-of-range or fractional value would name a class with no rule.
    expect(gridItemClass({ span: 8, offset: 6 })).toBe(
      'hielo-grid-item--span-8 hielo-grid-item--offset-4',
    );
    expect(gridItemClass({ offset: 3 }), 'a full-width item has no room to offset').toBe('');
    const invalid = [0, 13, 2.5, -1, Number.NaN] as GridColumns[];
    for (const value of invalid) {
      expect(
        gridItemClass({ span: value, push: value as GridShift, pull: value as GridShift }),
      ).toBe('');
    }
    // A valid span keeps its class beside an invalid offset, so the offset check stands alone.
    for (const offset of [12, 2.5, -1, Number.NaN] as GridShift[]) {
      expect(gridItemClass({ span: 6, offset })).toBe('hielo-grid-item--span-6');
    }
    // The defaults name no class, so an item's own CSS is never overridden by one.
    expect(gridItemClass({})).toBe('');
    expect(gridItemClass({ span: 12, offset: 0, push: 0, pull: 0 })).toBe('');
  });

  it('keeps each valid responsive span, including an explicit return to twelve', () => {
    expect(gridItemClass({ span: { medium: 8, wide: 12 }, offset: 6 })).toBe(
      'hielo-grid-item--responsive hielo-grid-item--span-medium-8 hielo-grid-item--span-wide-12 hielo-grid-item--offset-4',
    );
    expect(gridItemClass({ span: { base: 8, medium: 13 as GridColumns }, offset: 6 })).toBe(
      'hielo-grid-item--span-8 hielo-grid-item--offset-4',
    );
  });

  it("keep a caller's class, style, id and data attributes, beside Grid's minimum", () => {
    // A dropped hook stops an application scoping a theme or density, or styling the element.
    const body = html({ props: { probe: 'forward' } });
    for (const [id, block] of [
      ['s', 'hielo-space-between'],
      ['b', 'hielo-box'],
      ['g', 'hielo-grid'],
    ]) {
      const tag = new RegExp(`<\\w+ id="${id}"[^>]*>`).exec(body)?.[0] ?? '';
      expect(tag, id).toContain(`class="${block} mine"`);
      expect(tag, id).toContain(`data-probe="${id}"`);
      expect(tag, id).toMatch(/style="color: red;?/);
    }
    expect(/<div id="g"[^>]*>/.exec(body)?.[0]).toMatch(/style="[^"]*--_hielo-grid-min: 9rem/);
  });
});

describe('the layout stylesheet', () => {
  const css = readFileSync(new URL('../src/lib/layout/layout.css', import.meta.url), 'utf8');

  it('has a rule for every class the components can emit, and no other', () => {
    // A class the component emits without a rule does nothing; a rule nothing emits is a class
    // the manual would have to explain for no component. Every class a selector names counts,
    // since the twelve-column item classes apply only inside a twelve-column Grid.
    const selectors = [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{/g)].map(
      (match) => match[1]!,
    );
    const rules = new Set(
      selectors
        .flatMap((selector) => [...selector.matchAll(/\.(hielo-[\w-]+)/g)])
        .map((match) => match[1]!)
        .filter((name) => /^hielo-(?:space-between|box|grid-item|grid)(?:--[\w-]+)?$/.test(name)),
    );
    expect([...rules].sort()).toEqual([...emitted()].sort());
  });

  it("is what the manual's plain-HTML examples use", () => {
    // Documented markup that names a class the builders never emit silently does nothing.
    const known = emitted();
    for (const chapter of ['space_between', 'box', 'grid']) {
      const text = readFileSync(new URL(`docs/src/foundations/${chapter}.md`, project), 'utf8');
      const used = [
        ...text.matchAll(/\bhielo-(?:space-between|box|grid-item|grid)(?:--[\w-]+)?/g),
      ].map((match) => match[0]);
      expect(used.length, chapter).toBeGreaterThan(0);
      if (chapter === 'box') {
        const [, plain] = text.split(/^## Without Svelte\s*$/m);
        const section = plain?.split(/^## /m)[0] ?? '';
        for (const side of ['start', 'end']) {
          expect(section).toContain(`\`hielo-box--float-${side}\``);
        }
      }
      expect(
        used.filter((name) => !known.has(name)),
        chapter,
      ).toEqual([]);
    }
  });
});
