import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './MenuLinkProbe.svelte';

it('renders enabled link items as native anchors and removes disabled destinations', () => {
  const html = render(Probe).body;
  expect(html).toMatch(/<a href="#report"[^>]+role="menuitem"/);
  expect(html).toMatch(/<a href="#export" target="_blank" rel="noopener"[^>]+role="menuitem"/);
  expect(html).toMatch(
    /<div[^>]+role="menuitem"[^>]+aria-disabled="true"[^>]+data-item-id="locked"/,
  );
  expect(html).not.toContain('href="#locked"');
});
