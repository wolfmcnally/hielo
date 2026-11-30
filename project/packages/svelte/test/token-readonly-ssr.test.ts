import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './TokenReadonlyProbe.svelte';

it('keeps token names and limit toggle while distinguishing readonly and disabled buttons', () => {
  const html = render(Probe).body;
  expect(html).toContain('aria-label="Selected tags"');
  expect(html).toContain('Show 1 more');
  const alpha = /<button[^>]*aria-label="Remove Alpha"[^>]*>/.exec(html)![0];
  const beta = /<button[^>]*aria-label="Remove Beta"[^>]*>/.exec(html)![0];
  expect(alpha).toContain('aria-disabled="true"');
  expect(alpha).not.toContain(' disabled=');
  expect(beta).toContain(' disabled=');
  const description = /aria-describedby="([^"]+)"/.exec(alpha)![1];
  expect(html).toMatch(new RegExp(`id="${description}"[\\s\\S]*>First item<`));
});

it('emits vertical alignment only when requested with the same named list and controls', () => {
  expect(render(Probe).body).not.toContain('hielo-token-list--vertical');
  const vertical = render(Probe, { props: { alignment: 'vertical' } }).body;
  expect(vertical).toContain('hielo-token-list--vertical');
  expect(vertical).toContain('aria-label="Selected tags"');
  expect(vertical).toContain('Show 1 more');
});
