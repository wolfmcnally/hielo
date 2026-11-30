import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './PopoverTriggerProbe.svelte';

it('names the custom trigger, leaving visible defaults and panel names intact', () => {
  const html = render(Probe).body;
  const [plainTrigger, namedTrigger] = html.match(/<button[^>]* popovertarget="[^"]+"[^>]*>/g)!;
  expect(plainTrigger).not.toContain('aria-label=');
  expect(html).toContain('>Details<');
  expect(namedTrigger).toContain('aria-label="Storage details"');
  expect(namedTrigger).toContain('aria-expanded="false"');
  const target = /popovertarget="([^"]+)"/.exec(namedTrigger!)![1];
  expect(namedTrigger).toContain(`aria-controls="${target}"`);
  expect(html).toMatch(new RegExp(`id="${target}"[^>]* role="dialog"[^>]* aria-labelledby="`));
  expect(html).toContain('>Custom panel<');
});
