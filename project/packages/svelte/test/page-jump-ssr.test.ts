import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './PageJumpProbe.svelte';

it('renders the labelled jump only on known offset pagination and forwards disabled', () => {
  const html = render(Probe, { props: { disabled: true } }).body;
  expect(html.match(/inputmode="numeric"/g)).toHaveLength(1);
  const id = /<label[^>]* for="([^"]+)"[^>]*>Page number<\/label>/.exec(html)![1];
  const input = new RegExp(`<input[^>]*id="${id}"[^>]*>`).exec(html)![0];
  expect(input).toMatch(/ disabled[ =]/);
  expect(input).toContain('value="1"');
  expect(html).toContain('>Go<');
  expect(html).not.toContain('hielo-field-message__error');
});
