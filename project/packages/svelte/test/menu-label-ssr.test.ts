import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './MenuLabelProbe.svelte';

it('renders optional action names independently of descriptions and disabled state', () => {
  const html = render(Probe).body;
  const [view, save, remove] = html.match(/<div[^>]*role="menuitem"[^>]*>/g)!;
  expect(view).not.toContain('aria-label=');
  expect(save).toContain('aria-label="Save the first report"');
  expect(remove).toContain('aria-label="Remove the selected report"');
  expect(remove).toContain('aria-disabled="true"');
  const description = /aria-describedby="([^"]*)"/.exec(remove!)![1];
  expect(html).toContain(`id="${description}" aria-hidden="true">The report is locked<`);
});
