import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import DatePlaceholderProbe from './DatePlaceholderProbe.svelte';

it('keeps date placeholders independent from the labels of the native controls', () => {
  const { body } = render(DatePlaceholderProbe);
  const input = (id: string) => body.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0];
  expect(input('delivery-date')).toContain('placeholder="2026-11-25"');
  expect(input('delivery-date')).toContain('aria-describedby=');
  expect(body).toContain('for="delivery-date">Delivery date</label>');
  expect(input('default-date')).toContain('placeholder="YYYY-MM-DD"');
  expect(input('empty-date')).toContain('placeholder=""');
  // A month field takes the catalogue's month format.
  expect(input('month-date'), 'month placeholder').toContain('placeholder="AAAA-MM"');
});
