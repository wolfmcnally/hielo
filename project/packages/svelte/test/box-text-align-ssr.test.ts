import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Box from '../src/lib/layout/Box.svelte';

it('adds only the requested logical alignment, preserving the element and direction', () => {
  const children = createRawSnippet(() => ({ render: () => '<span>Storage</span>' }));
  const plain = render(Box, { props: { as: 'p', dir: 'rtl', children } }).body;
  for (const textAlign of ['start', 'center', 'end'] as const) {
    const assigned = render(Box, { props: { as: 'p', dir: 'rtl', children, textAlign } }).body;
    const modifier = ` hielo-box--text-align-${textAlign}`;
    expect(assigned).toContain(modifier);
    expect(assigned.replace(modifier, '')).toBe(plain);
  }
});
