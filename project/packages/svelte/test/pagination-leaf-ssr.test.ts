import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import OpenEndProbe from './PaginationOpenEndProbe.svelte';
import Probe from './PaginationLeafProbe.svelte';

function nav(markup: string, label: string) {
  return new RegExp(`<nav[^>]+aria-label="${label}"[^>]*>([\\s\\S]*?)</nav>`).exec(markup)![1]!;
}

it('keeps the default page window and shows a total only for compact offset pagination', () => {
  const html = render(Probe).body;
  expect(nav(html, 'Normal')).toContain('aria-current="page"');
  expect(nav(html, 'Compact')).toContain('Page 1 / 12');
  expect(nav(html, 'Compact')).not.toContain('hielo-pagination__page');
  expect(nav(html, 'Cursor')).toContain('Page 1');
  expect(nav(html, 'Cursor')).not.toContain('Page 1 /');
});

it('disables both step and page controls without hiding the current page', () => {
  const html = nav(render(Probe, { props: { disabled: true } }).body, 'Normal');
  expect(html.match(/<button/g)).toHaveLength(html.match(/<button[^>]* disabled=/g)!.length);
  expect(html).toContain('aria-current="page"');
});

it('renders an unconfirmed open-ended page exactly as the default sequential display', () => {
  const open = render(OpenEndProbe, { props: { openEnd: true } }).body;
  expect(open).toBe(render(OpenEndProbe, { props: { openEnd: false } }).body);
  for (const index of [1, 7]) {
    expect(nav(open, `Normal ${index}`)).not.toContain('hielo-pagination__page');
    expect(nav(open, `Compact ${index}`)).toContain(`Page ${index}<`);
  }
});
