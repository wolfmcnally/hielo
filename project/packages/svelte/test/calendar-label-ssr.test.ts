import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './CalendarLabelProbe.svelte';

it('names the calendar grid while preserving its separate live month heading', () => {
  const grid = (props: { ariaLabel?: string; labelledBy?: string }) => {
    const html = render(Probe, { props }).body;
    const month = /id="([^"]+-month)" aria-live="polite"/.exec(html)![1];
    return { month, grid: /<table[^>]*role="grid"[^>]*>/.exec(html)![0] };
  };
  const plain = grid({});
  expect(plain.grid).toContain(`aria-labelledby="${plain.month}"`);
  const literal = grid({ ariaLabel: 'Due dates' });
  expect(literal.grid).toContain('aria-label="Due dates"');
  expect(literal.grid).not.toContain('aria-labelledby=');
  const external = grid({ ariaLabel: 'Fallback', labelledBy: 'calendar-caption' });
  expect(external.grid).toContain('aria-labelledby="calendar-caption"');
});
