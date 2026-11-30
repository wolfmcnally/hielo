import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Box from '../src/lib/layout/Box.svelte';

it('adds only the requested display class, and nothing when display is omitted', () => {
  const children = createRawSnippet(() => ({ render: () => '<span>Two objects</span>' }));
  const plain = render(Box, { props: { as: 'span', padding: 2, children } }).body;
  expect(plain).not.toContain('display');
  for (const display of ['block', 'inline', 'inline-block'] as const) {
    const assigned = render(Box, { props: { as: 'span', padding: 2, children, display } }).body;
    const modifier = ` hielo-box--display-${display}`;
    expect(assigned).toContain(modifier);
    expect(assigned.replace(modifier, '')).toBe(plain);
  }
});

it('preserves the default Box markup and adds the display-none class', () => {
  const children = createRawSnippet(() => ({ render: () => '<span>Two objects</span>' }));
  const props = { id: 'archived-resources', padding: 2 as const, children };
  const plain = render(Box, { props }).body;
  const hidden = render(Box, { props: { ...props, display: 'none' } }).body;

  expect(hidden).toBe(
    plain.replace(/class="(hielo-box[^"]*)"/, 'class="$1 hielo-box--display-none"'),
  );
});
