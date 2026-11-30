import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import ParsedInputAutocompleteProbe from './ParsedInputAutocompleteProbe.svelte';

it('renders native autocomplete for opted-in time fields and keeps the default off', () => {
  const { body } = render(ParsedInputAutocompleteProbe);
  const input = (id: string) => body.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0];
  expect(input('start')).toContain('autocomplete="on"');
  expect(input('start')).toContain('aria-describedby');
  expect(input('locked')).toContain('autocomplete="on"');
  expect(input('locked')).toContain('readonly');
  expect(input('end')).toContain('autocomplete="off"');
  expect(input('day')).toContain('autocomplete="off"');
});
