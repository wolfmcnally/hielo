import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './DividerContentProbe.svelte';

it('renders horizontal authored content once and keeps the native separators', () => {
  const html = render(Probe).body;
  expect(html).toMatch(/<div id="wide" class="[^"]*hielo-divider--labelled/);
  expect(html.match(/<strong>Uploaded documents<\/strong>/g)).toHaveLength(1);
  expect(html).toMatch(/<hr id="plain" class="hielo-divider probe"/);
  expect(html).toMatch(
    /<hr id="vertical" aria-orientation="vertical" class="hielo-divider hielo-divider--vertical"/,
  );
  expect(html).not.toContain('Ignored vertical content');
});
