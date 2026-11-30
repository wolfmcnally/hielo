import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import DateOnlyRangeProbe from './DateOnlyRangeProbe.svelte';

it('summarizes only dates while retaining the existing applied wall-clock range', () => {
  const { body } = render(DateOnlyRangeProbe);
  expect(body).toContain('Mar 8, 2026 – Mar 9, 2026 (America/New_York)');
  expect(body).toMatch(/data-testid="applied-range">[^<]*2026-03-08T09:15[^<]*2026-03-09T13:30/);
  expect(body).toContain('data-testid="changes">0');
});
