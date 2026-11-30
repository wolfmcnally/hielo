import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './ToggleIconProbe.svelte';

it('uses the pressed-state icon while keeping stable button names and fallback', () => {
  const initial = render(Probe).body;
  const pressed = render(Probe, { props: { initial: true } }).body;
  const pin = (html: string) => /<button[^>]*aria-label="Pin"[^>]*>/.exec(html)?.[0];
  expect(pin(initial)).toContain('aria-pressed="false"');
  expect(pin(pressed)).toContain('aria-pressed="true"');
  expect(initial.match(/data-icon="off"/g)).toHaveLength(2);
  expect(pressed.match(/data-icon="off"/g)).toHaveLength(1);
  expect(pressed.match(/data-icon="on"/g)).toHaveLength(2);
});
