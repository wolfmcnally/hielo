import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './SelectSelectedProbe.svelte';

it('renders chosen content for the button while retaining the canonical value and input fallback', () => {
  const html = render(Probe).body.replace(/<!--[^]*?-->/g, '');
  expect(html).toMatch(/class="hielo-visually-hidden[^"]*">Alpha report<\/span>/);
  expect(html).toMatch(/aria-hidden="true"><strong>Custom first-id<\/strong>/);
  expect(html.match(/Custom first-id/g)).toHaveLength(1);
  expect(html).toContain('placeholder="Alpha report"');
  expect(html).toContain('name="select" value="first-id"');
});
