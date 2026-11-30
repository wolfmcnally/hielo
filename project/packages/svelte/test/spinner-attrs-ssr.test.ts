import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './SpinnerAttrsProbe.svelte';

it('forwards native SVG attributes and applies muted tone with the existing name contract', () => {
  const html = render(Probe).body;
  const svg = /<svg[^>]*id="muted-spinner"[^>]*>/.exec(html)![0];
  expect(svg).toContain('data-probe="muted"');
  expect(svg).toContain('hielo-spinner--large hielo-spinner--muted authored');
  expect(svg).toContain('role="img"');
  expect(svg).toContain('aria-label="Loading records"');
  expect(svg).not.toContain('aria-hidden');
  expect(svg).toContain('focusable="false"');
  expect(html).toMatch(/<svg[^>]*data-probe="accent"[^>]*aria-hidden="true"/);
});
