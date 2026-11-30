import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import LiveRegionProbe from './LiveRegionProbe.svelte';

// Announcer mode, two empty hidden regions, is proved by primitives-ssr.test.ts.
const body = render(LiveRegionProbe).body;
const strip = (html: string) => html.replace(/<!--.*?-->/g, '').trim();
// A case's source and region, in order, as { tag, attributes, content }.
const html = (name: string) =>
  body.match(new RegExp(`data-case="${name}"[^>]*>(.*?)</(?:section|p)>`, 's'))?.[1] ?? '';
const elements = (name: string) => {
  return [...html(name).matchAll(/<(div|span)([^>]*)>(.*?)<\/\1>/gs)].map((match) => ({
    tag: match[1],
    attributes: match[2]!,
    content: strip(match[3]!),
  }));
};

it('shows content apart from one empty polite region present on the server', () => {
  // A region inserted together with its first message is not announced, so the region the
  // content is announced through must exist, empty, before the content is read.
  const [source, region, extra] = elements('default');
  expect(extra, 'more than a source and a region').toBeUndefined();
  expect([source?.tag, source?.content]).toEqual(['div', 'Draft 1 saved']);
  expect(source?.attributes, 'the content is itself the live region').not.toContain('aria-live');
  expect(source?.attributes, 'the shown content is hidden').not.toMatch(/hidden|inert/);
  expect(region?.content, 'the region holds the message in server markup').toBe('');
  expect(region?.attributes).toContain('aria-live="polite"');
  expect(region?.attributes).toContain('aria-atomic="true"');
  expect(region?.attributes).toContain('hielo-live-region');
});

it('applies assertive, visually hidden and span each on its own', () => {
  expect(elements('assertive')[1]?.attributes).toContain('aria-live="assertive"');
  const [hiddenSource, hiddenRegion] = elements('hidden');
  expect(hiddenSource?.attributes).toMatch(/\shidden(?:=""|\s|$)/);
  expect(hiddenSource?.attributes).toMatch(/\sinert(?:=""|\s|$)/);
  expect(hiddenRegion?.attributes, 'the region is hidden too').not.toMatch(/\s(?:hidden|inert)/);
  const inline = elements('inline');
  expect(
    inline.map((element) => element.tag),
    'a div inside a paragraph',
  ).toEqual(['span', 'span']);
  expect(inline[0]?.content).toBe('draft 1');
});

it('adds no whitespace beside inline content', () => {
  // A space between or inside the two elements would show before the following period.
  const text = html('inline')
    .replace(/<!--.*?-->/g, '')
    .replace(/<[^>]+>/g, '');
  expect(text, 'whitespace was rendered beside the content').toBe('Last saved: draft 1.');
});

it('puts the caller class on the content, not on the region', () => {
  const [source, region] = elements('class');
  expect(source?.attributes).toMatch(/class="[^"]*\bstatus\b/);
  expect(region?.attributes, 'the class reached the region').not.toMatch(/\bstatus\b/);
});

it('renders both elements while the content is empty', () => {
  expect(
    elements('empty').map((element) => [element.tag, element.content]),
    'an element is omitted while the content is empty',
  ).toEqual([
    ['div', ''],
    ['div', ''],
  ]);
});
