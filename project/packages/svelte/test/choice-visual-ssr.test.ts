import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './ChoiceVisualProbe.svelte';

it('renders a visual label with the canonical accessible name and description in each picker', () => {
  const html = render(Probe).body;
  expect(html.match(/data-value="first-id" aria-label="Alpha report"/g)).toHaveLength(3);
  expect(html.match(/aria-hidden="true"><strong>Custom display<\/strong>/g)).toHaveLength(3);
  expect(html.match(/aria-disabled="true" aria-describedby="[^"]+-secondary"/g)).toHaveLength(3);
  expect(html.match(/>No access</g)).toHaveLength(3);
});
