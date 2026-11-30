import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './DateRangeModeProbe.svelte';

it('shows a controlled value only where its range mode permits it', () => {
  for (const mode of [undefined, 'relative', 'absolute'] as const) {
    const html = render(Probe, { props: { mode } }).body;
    expect(html).toContain(mode === 'absolute' ? 'No range chosen' : 'Last 7 days (Europe/Paris)');
    expect(html).toContain('aria-disabled="true"');
    expect(html).not.toContain('popovertarget');
  }
});
