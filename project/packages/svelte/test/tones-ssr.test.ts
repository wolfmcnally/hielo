import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Badge from '../src/lib/feedback/Badge.svelte';
import Spinner from '../src/lib/primitives/Spinner.svelte';

it('keeps the spinner decorative or named independently of its tone', () => {
  const accent = render(Spinner, { props: { tone: 'on-accent' } }).body;
  expect(accent).toContain('hielo-spinner--on-accent');
  expect(accent).toContain('aria-hidden="true"');

  const inherited = render(Spinner, { props: { ariaLabel: 'Loading' } }).body;
  expect(inherited).not.toContain('hielo-spinner--on-accent');
  expect(inherited).toContain('aria-label="Loading"');
});

it('keeps the badge tone and text in both emphasis modes', () => {
  const children = createRawSnippet(() => ({ render: () => '<span>Active</span>' }));
  const outline = render(Badge, { props: { tone: 'success', children } }).body;
  const solid = render(Badge, { props: { tone: 'success', emphasis: 'solid', children } }).body;
  expect(outline).not.toContain('hielo-badge--solid');
  expect(solid).toContain('hielo-badge--solid');

  for (const markup of [outline, solid]) {
    expect(markup).toContain('hielo-badge--success');
    expect(markup).toContain('Active');
  }
});
