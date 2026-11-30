import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import ColumnLayout from '../src/lib/layout/ColumnLayout.svelte';

describe('column layout spacing', () => {
  it('adds the no-gap class without passing the gap option to the HTML element', () => {
    const { body } = render(ColumnLayout, { props: { columns: 4, gap: 'none', id: 'settings' } });
    expect(body).toContain('hielo-column-layout--columns-4');
    expect(body).toContain('hielo-column-layout--no-gap');
    expect(body).toContain('id="settings"');
    expect(body).not.toContain(' gap=');
  });

  it.each([undefined, 'normal'] as const)('keeps the default class for %s spacing', (gap) => {
    expect(render(ColumnLayout, { props: { gap } }).body).not.toContain(
      'hielo-column-layout--no-gap',
    );
  });
});

it('adds dividers only when requested and keeps decorations out of server markup', () => {
  const { body } = render(ColumnLayout, { props: { dividers: true, id: 'settings' } });
  expect(body).toContain('hielo-column-layout--dividers');
  expect(body).toContain('id="settings"');
  expect(body).not.toMatch(/ dividers=|hielo-column-layout__divider|role="separator"/);
  expect(render(ColumnLayout, { props: { dividers: false } }).body).not.toContain(
    'hielo-column-layout--dividers',
  );
});

it('sets an independent column minimum and keeps the caller’s inline styles', () => {
  const { body } = render(ColumnLayout, {
    props: { columns: 3, minColumnWidth: '10rem', gap: 'none', style: 'color: red' },
  });
  expect(body).toContain('hielo-column-layout--columns-3');
  expect(body).toContain('hielo-column-layout--no-gap');
  expect(body).toMatch(/style="color: red; --_hielo-column-layout-min: 10rem;?"/);
  expect(body).not.toContain('minColumnWidth=');
});

it('drops a column minimum that could end its declaration, keeping the caller’s inline styles', () => {
  // The minimum is joined into the style attribute as text, so it passes the same check as the
  // header and container offsets (layout/css-value.ts) before it is declared.
  const { body } = render(ColumnLayout, {
    props: { minColumnWidth: '10rem; color: blue', style: 'color: red' },
  });
  expect(body, 'the unsafe minimum reached the style attribute').toMatch(/style="color: red;?"/);
  expect(body).not.toContain('--_hielo-column-layout-min');
});
