import { render } from 'svelte/server';
import { expect, it, vi } from 'vitest';

import DateRangeValidationProbe from './DateRangeValidationProbe.svelte';

it('renders the applied range without running a draft validator', () => {
  const validate = vi.fn(() => 'Unavailable range');
  const { body } = render(DateRangeValidationProbe, { props: { validate } });
  expect(body).toContain('Nov 20, 2026, 00:00 – Nov 22, 2026, 23:59 (UTC)');
  expect(body).not.toContain('Unavailable range');
  expect(validate).not.toHaveBeenCalled();
});
