import type { Component } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Icon from '../src/lib/primitives/Icon.svelte';
import { stockGlyphs } from '../src/lib/primitives/icon-glyphs';
import Spinner from '../src/lib/primitives/Spinner.svelte';
import IconProbe from './IconProbe.svelte';

const html = (component: Component<never>, props: Record<string, unknown> = {}) =>
  render(component as Component<Record<string, unknown>>, { props }).body.replace(
    /<!--[^>]*-->/g,
    '',
  );

// The opening tag's attributes, whatever order they serialize in.
function attributes(svg: string): Record<string, string> {
  const tag = /<svg([^>]*)>/.exec(svg)?.[1] ?? '';
  return Object.fromEntries([...tag.matchAll(/\s([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

describe('icon glyph lookup', () => {
  const probe = html(IconProbe);
  const svgs = [...probe.matchAll(/<svg[\s\S]*?<\/svg>/g)].map((m) => m[0]);
  const drawn = (label: string) => svgs.find((svg) => attributes(svg)['aria-label'] === label);
  const stockRefresh = 'M13 8a5 5 0 1 1-1.5-3.6';

  it('takes a name from the nearest provider that defines it, then its ancestors', () => {
    expect(drawn('outer'), 'the outer provider was ignored').toContain('d="M1 outer"');
    expect(attributes(drawn('outer')!).viewBox, 'the custom view box was lost').toBe('0 0 24 24');
    expect(drawn('inner'), 'the nested provider did not take precedence').toContain('d="M1 inner"');
    expect(drawn('inherited'), 'a name was not inherited from the parent provider').toContain(
      'd="M1 custom"',
    );
  });

  it('falls back to the stock glyph, and draws nothing for a name no layer owns', () => {
    expect(drawn('stock'), 'a partial set hid a stock glyph').toContain('d="M4 4l8 8M12 4l-8 8"');
    expect(drawn('prototype'), 'an inherited object member was drawn').toBeUndefined();
    expect(drawn('missing'), 'an unknown name was drawn').toBeUndefined();
  });

  it('draws its own glyph inside a provider, which still serves the names around it', () => {
    const own = drawn('own');
    expect(own, 'the own glyph was not drawn').toBeDefined();
    expect(own!.match(/<(path|circle)\b/g), 'the own glyph lost or gained shapes').toEqual([
      '<path',
      '<circle',
    ]);
    expect(own, 'the own glyph lost its path').toContain('d="M1 own"');
    expect(own, 'a provider glyph replaced the own glyph').not.toContain('M1 inner');
    expect(attributes(own!).viewBox, 'the own view box was lost').toBe('0 0 20 20');
  });

  it('uses the stock glyph outside every provider', () => {
    expect(drawn('before'), 'stock art was not used before the provider').toContain(stockRefresh);
    expect(drawn('after'), 'a provider leaked past its children').toContain(stockRefresh);
  });
});

describe('icon and spinner accessibility', () => {
  // Raw ARIA a caller might pass despite the types; it must not mix the two modes.
  const conflicting = { role: 'button', 'aria-hidden': 'false', 'aria-label': 'raw' };

  for (const [title, component, props] of [
    ['an icon', Icon, { name: 'close' }],
    ['a spinner', Spinner, {}],
  ] as const) {
    it(`names ${title} as an image when it has a label, and hides it otherwise`, () => {
      const named = attributes(
        html(component, { ...props, ...conflicting, ariaLabel: '  Close  ' }),
      );
      expect(named.role, 'a labelled graphic is not an image').toBe('img');
      expect(named['aria-label'], 'the label was not trimmed').toBe('Close');
      expect(named['aria-hidden'], 'a labelled graphic is hidden').toBeUndefined();
      expect(named.focusable).toBe('false');

      const decorative = attributes(html(component, { ...props, ...conflicting, ariaLabel: ' ' }));
      expect(decorative['aria-hidden'], 'a blank label is not decorative').toBe('true');
      expect(decorative.role, 'a decorative graphic has a role').toBeUndefined();
      expect(decorative['aria-label'], 'a decorative graphic has a name').toBeUndefined();
    });
  }

  it('gives a spinner no live or busy semantics of its own', () => {
    const svg = html(Spinner, { ariaLabel: 'Loading reports' });
    expect(svg).not.toMatch(/aria-(live|busy)|role="(status|progressbar)"/);
  });
});

describe('icon glyph source', () => {
  it('draws an own glyph exactly as the same glyph found by name (source parity)', () => {
    const props = { ariaLabel: 'Quota', size: 'large', tone: 'warning', class: 'x' };
    const named = html(Icon, { ...props, name: 'warning' });
    expect(named, 'the stock warning glyph is missing').toContain('<path');
    expect(html(Icon, { ...props, glyph: stockGlyphs.warning }), 'the sources diverged').toBe(
      named,
    );
  });

  it('draws nothing from untyped input with both sources or neither', () => {
    // The type refuses these; a caller without it must not get a silent winner.
    const glyph = stockGlyphs.close;
    expect(html(Icon, { name: 'close', glyph, ariaLabel: 'Both' }), 'both sources drew').toBe('');
    expect(html(Icon, { ariaLabel: 'Neither' }), 'no source drew').toBe('');
  });
});

describe('icon tone', () => {
  it('adds only its colour class to the drawing', () => {
    const plain = html(Icon, { name: 'warning', ariaLabel: 'Quota', size: 'large', class: 'x' });
    const toned = html(Icon, {
      name: 'warning',
      ariaLabel: 'Quota',
      size: 'large',
      class: 'x',
      tone: 'warning',
    });
    expect(toned, 'a tone changed more than its colour class').toBe(
      plain.replace('hielo-icon--large x', 'hielo-icon--large hielo-icon--warning x'),
    );
  });

  it('leaves the class list unchanged when omitted', () => {
    // Only the application-owned classes: the scope class belongs to the compiler.
    const owned = attributes(html(Icon, { name: 'close' })).class?.replace(/ svelte-\S+/, '');
    expect(owned).toBe('hielo-icon');
  });
});
