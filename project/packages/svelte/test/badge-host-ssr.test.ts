import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import BadgeHostProbe from './BadgeHostProbe.svelte';

it('renders native attributes on the same span as the badge classes and text', () => {
  const { body } = render(BadgeHostProbe);
  const root = body.match(/<span[^>]*id="planned-badge"[^>]*>/)?.[0];
  expect(root).toContain('data-category="planned"');
  expect(root).toContain('aria-describedby="category-help"');
  expect(root).toContain('style="border-radius: 3px"');
  expect(root).toContain('hielo-badge--neutral planned');
  expect(root).not.toMatch(/ (role|tabindex|element)=/);
  expect(body).toContain('hielo-badge--warning hielo-badge--solid');
});
