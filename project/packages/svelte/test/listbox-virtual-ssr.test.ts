import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import OptionList from '../src/lib/choice/OptionList.svelte';
import type { ChoiceEntry } from '../src/lib/choice/options.js';

// Four groups of 250 build agents: 1,000 options in display order.
const agents: ChoiceEntry[] = ['Linux', 'macOS', 'Windows', 'ARM'].map((pool, g) => ({
  label: `${pool} pool`,
  options: Array.from({ length: 250 }, (_, i) => ({
    value: `agent-${g * 250 + i + 1}`,
    label: `${pool} agent ${i + 1}`,
  })),
}));
const virtualization = { height: '16rem' };

const options = (body: string) => body.match(/role="option"/g) ?? [];
// The option with a position and set size among its siblings, by its label.
const placed = (position: number, size: number, label: string) =>
  new RegExp(
    `aria-posinset="${position}" aria-setsize="${size}">(?:<!--[^>]*-->)*<span[^>]*>${label}<`,
  );

it('renders a bounded window of a large list, each option placed among its siblings', () => {
  const { body } = render(OptionList, {
    props: { entries: agents, ariaLabel: 'Build agent', virtualization },
  });
  // 16rem at the 32px estimate is eight rows, plus eight of overscan: the heading and 15 options.
  expect(options(body)).toHaveLength(15);
  expect(body.match(/aria-setsize="250"/g)).toHaveLength(15);
  expect(body).toMatch(placed(1, 250, 'Linux agent 1'));
  expect(body).toMatch(placed(15, 250, 'Linux agent 15'));
  expect(body).toMatch(
    /role="group" aria-labelledby="([^"]+)"[^>]*>[\s\S]*id="\1"[^>]*>\s*Linux pool/,
  );
  expect(body).not.toContain('macOS pool');
  expect(body).toMatch(/role="listbox"[^>]*style="block-size: 16rem; overflow-y: auto;"/);
});

it('renders a list shorter than the window whole, placing ungrouped options among themselves', () => {
  const regions = ['us', 'eu', 'ap'].map((value) => ({ value, label: `Region ${value}` }));
  const edge = {
    label: 'Edge',
    options: regions
      .map((r) => ({ value: `edge-${r.value}`, label: `Edge ${r.value}` }))
      .slice(0, 2),
  };
  const { body } = render(OptionList, {
    props: { entries: [...regions, edge], ariaLabel: 'Region', virtualization },
  });
  expect([...body.matchAll(/data-value="([^"]+)"/g)].map((match) => match[1])).toEqual([
    'us',
    'eu',
    'ap',
    'edge-us',
    'edge-eu',
  ]);
  expect(body).toMatch(placed(1, 3, 'Region us'));
  expect(body).toMatch(placed(2, 3, 'Region eu'));
  expect(body).toMatch(placed(3, 3, 'Region ap'));
  expect(body).toMatch(placed(1, 2, 'Edge us'));
  expect(body).toMatch(placed(2, 2, 'Edge eu'));
  expect(body).not.toContain('hielo-listbox__spacer');
});

it('shows the heading of a group with no options without naming an empty group', () => {
  const { body } = render(OptionList, {
    props: {
      entries: [{ label: 'Retired pool', options: [] }, ...agents],
      ariaLabel: 'Build agent',
      virtualization,
    },
  });
  expect(body).toMatch(
    /<div class="hielo-listbox__heading[^"]*" aria-hidden="true"[^>]*>\s*Retired pool/,
  );
  expect(body.match(/role="group"/g)).toHaveLength(1);
});

it('without virtualization renders every option, unpositioned, in normal flow', () => {
  const { body } = render(OptionList, { props: { entries: agents, ariaLabel: 'Build agent' } });
  expect(options(body)).toHaveLength(1000);
  expect(body).not.toMatch(/aria-setsize|aria-posinset|block-size|hielo-listbox__spacer/);
});
