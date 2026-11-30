import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './MultiselectTokensProbe.svelte';

it('hides only the token group and keeps the canonical selection and named form values', () => {
  const normal = render(Probe).body;
  const hidden = render(Probe, { props: { hideTokens: true } }).body;
  expect(normal).toContain('aria-label="Remove Alpha"');
  expect(normal).toContain('Show 1 more');
  expect(hidden).not.toMatch(/Remove Alpha|Show 1 more|hielo-token-list/);
  for (const html of [normal, hidden]) {
    expect(html.match(/aria-selected="true"/g)).toHaveLength(2);
    expect(html).toContain('name="reports" value="first-id"');
    expect(html).toContain('name="reports" value="next-id"');
  }
});

it('renders limited inline tokens and lets hidden mode override inline mode', () => {
  const inline = render(Probe, { props: { inlineTokens: true } }).body;
  const hidden = render(Probe, { props: { hideTokens: true } }).body;
  const both = render(Probe, { props: { inlineTokens: true, hideTokens: true } }).body;
  expect(inline).toContain('hielo-picker__tokens');
  expect(inline).toContain('aria-label="Remove Alpha"');
  expect(inline).toContain('Show 1 more');
  expect(inline).toContain('name="reports" value="next-id"');
  expect(both).not.toMatch(/hielo-picker__tokens|Remove Alpha|Show 1 more|hielo-token-list/);
  for (const html of [hidden, both]) {
    expect(html.match(/aria-selected="true"/g)).toHaveLength(2);
    expect(html).toContain('name="reports" value="first-id"');
    expect(html).toContain('name="reports" value="next-id"');
  }
});
