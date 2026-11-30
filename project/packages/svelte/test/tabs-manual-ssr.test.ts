import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './TabsManualProbe.svelte';

it('starts manual tabs with the same selected panel and tab stop as automatic tabs', () => {
  const manual = render(Probe, { props: { keyboardActivationMode: 'manual' } }).body;
  const automatic = render(Probe).body;
  expect(manual).toBe(automatic);
  expect(manual).toContain('First panel');
  expect(manual).not.toMatch(/Disabled panel|Third panel|Fourth panel/);
  const tabs = manual.match(/<button[^>]+role="tab"[^>]*>/g)!;
  expect(tabs.filter((tab) => tab.includes('tabindex="0"'))).toHaveLength(1);
  expect(tabs[0]).toContain('aria-selected="true"');
});
