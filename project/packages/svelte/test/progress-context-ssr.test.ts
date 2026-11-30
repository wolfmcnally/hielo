import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import ProgressContextProbe from './ProgressContextProbe.svelte';

it('renders all contexts with the same value and label semantics', () => {
  const { body } = render(ProgressContextProbe);
  expect(body).toContain('class="hielo-progress ');
  expect(body).toMatch(/hielo-alert[\s\S]*?hielo-progress--embedded/);
  expect(body).toMatch(/hielo-key-value-pairs[\s\S]*?hielo-progress--compact/);
  const bars = [...body.matchAll(/<div[^>]*role="progressbar"[^>]*>/g)].map(([tag]) => tag);
  expect(bars.map((tag) => /aria-valuenow="(\d+)"/.exec(tag)?.[1])).toEqual(['25', '45', '60']);
  expect(bars.every((tag) => tag.includes('aria-labelledby'))).toBe(true);
  expect(body).not.toContain('Open report');
});
