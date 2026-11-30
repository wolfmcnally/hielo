import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import DateRangeActionsProbe from './DateRangeActionsProbe.svelte';

it('renders the applied range and keeps absolute draft actions in the closed editor', () => {
  const { body } = render(DateRangeActionsProbe);
  expect(body).toContain('Nov 20, 2026, 07:00 – Nov 22, 2026, 21:00 (Asia/Kathmandu)');
  expect(body).not.toContain('Use saved dates');
  expect(body).not.toContain('Use unavailable dates');
});
