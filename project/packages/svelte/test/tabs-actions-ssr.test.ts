import { type AST, parse } from 'svelte/compiler';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './TabsManualProbe.svelte';

function attribute(element: AST.RegularElement, name: string) {
  const attr = element.attributes.find((attr) => attr.type === 'Attribute' && attr.name === name);
  if (attr?.type !== 'Attribute' || !Array.isArray(attr.value)) return;
  const [value] = attr.value;
  return value?.type === 'Text' ? value.data : undefined;
}

it('renders actions after the tab list and before the panels, never inside the tab list', () => {
  const body = render(Probe, { props: { withActions: true } }).body;
  const list = body.match(/<div[^>]*role="tablist"[^>]*>[\s\S]*?<\/div>/)![0];
  expect(list).not.toContain('Refresh');
  const after = body.slice(body.indexOf(list) + list.length);
  expect(after.indexOf('Refresh')).toBeGreaterThanOrEqual(0);
  expect(after.indexOf('Refresh')).toBeLessThan(after.indexOf('role="tabpanel"'));
  expect(body).toContain('hielo-tabs--actions');
  const tabs = parse(body, { modern: true }).fragment.nodes.find(
    (node) =>
      node.type === 'RegularElement' &&
      attribute(node, 'class')?.split(/\s+/).includes('hielo-tabs'),
  );
  const children = (tabs?.type === 'RegularElement' ? tabs.fragment.nodes : [])
    .filter((node) => node.type === 'RegularElement')
    .map((node) =>
      attribute(node, 'class')?.split(/\s+/).includes('hielo-tabs__actions')
        ? 'actions'
        : (attribute(node, 'role') ?? node.name),
    );
  expect(children, 'Default Tabs lost direct list, action and panel children.').toEqual([
    'tablist',
    'actions',
    'tabpanel',
    'tabpanel',
    'tabpanel',
    'tabpanel',
  ]);
});

it('keeps the root, tab list and panels unchanged when actions are omitted', () => {
  const body = render(Probe).body;
  expect(body).not.toMatch(/hielo-tabs__actions|hielo-tabs--actions/);
  // Hydration markers and whitespace aside, the root keeps its own class and holds exactly the
  // tab list and then the four panels.
  const elements = body.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><');
  const tabs = elements.slice(
    elements.indexOf('<div class="hielo-tabs '),
    elements.indexOf('<output>'),
  );
  expect(tabs).toMatch(
    /^<div class="hielo-tabs svelte-[\w-]+"><div[^>]*role="tablist"[^>]*>(?:<button[^>]*role="tab"[^>]*>[^<]*<\/button>){4}<\/div>(?:<div[^>]*role="tabpanel"[^>]*>[^<]*<\/div>){4}<\/div>$/,
  );
});

it('adds the padding opt-out to every server-rendered panel only when requested', () => {
  const omitted = render(Probe).body;
  const normal = render(Probe, { props: { panelPadding: 'normal' } }).body;
  const unpadded = render(Probe, { props: { panelPadding: 'none' } }).body;
  const modifier = 'hielo-tabs__panel--unpadded';

  expect([omitted, normal], 'omitted and normal SSR markup must match without the opt-out').toEqual(
    [omitted.replaceAll(modifier, ''), omitted.replaceAll(modifier, '')],
  );

  let markedPanels = 0;
  const normalized = unpadded.replace(/<div\b[^>]*role="tabpanel"[^>]*>/g, (tag) => {
    const panel = tag.replace(/ class="[^"]*"/, (classes) => classes.replace(` ${modifier}`, ''));
    if (panel !== tag) markedPanels++;
    return panel;
  });
  expect(
    { body: normalized, markedPanels },
    'only the panel classes may change in unpadded SSR markup',
  ).toEqual({ body: omitted, markedPanels: 4 });
});
