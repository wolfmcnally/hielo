import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import DisabledRowsProbe from './DisabledRowsProbe.svelte';

const REASON = 'Locked by retention';
const views = (controller: 'disables' | 'silent') => {
  const html = render(DisabledRowsProbe, { props: { controller } }).body;
  const view = (name: string) =>
    new RegExp(`<section data-view="${name}">([\\s\\S]*?)</section>`).exec(html)![1]!;
  const table = view('table');
  const row = (key: string) =>
    new RegExp(`<tr[^>]*data-row-key="${key}"[\\s\\S]*?</tr>`).exec(table)![0];
  return { table, row, tree: view('tree'), cards: view('cards') };
};
const refused = (markup: string) => markup.match(/aria-disabled="true"/g)?.length ?? 0;
// The text each refused control is described by, read through its `aria-describedby`.
const explanations = (markup: string) =>
  [...markup.matchAll(/aria-disabled="true"[^>]*aria-describedby="([^"]+)"/g)].map(
    (match) => new RegExp(`id="${match[1]}"[^>]*>([^<]*)<`).exec(markup)?.[1],
  );

describe('a disabled row over one shared controller', () => {
  it('is disabled by the controller alone, and explained by each view the same way', () => {
    const { row, tree, cards } = views('disables');
    const locked = row('b');
    // Selection, inline editing, activation and the row's own action: four refused controls,
    // each described by the reason. An enabled row refuses nothing.
    expect(locked).toMatch(/aria-label="Select beta\.csv"[^>]*aria-disabled="true"/);
    expect(locked, 'the row action is offered on a disabled row').toMatch(
      /role="menuitem"[^>]*aria-disabled="true"/,
    );
    expect(explanations(locked)).toEqual([REASON, REASON, REASON, REASON]);
    expect(refused(row('a')), 'an enabled row is refused').toBe(0);
    expect(tree, 'the tree item is not named with its reason').toMatch(
      new RegExp(`data-label="beta\\.csv"[\\s\\S]*>${REASON}<`),
    );
    expect(explanations(cards)).toEqual([REASON]);
  });

  it('is not disabled by a view reason the supplied controller does not share', () => {
    // A reason used to refuse in the tree, block only rearranging in the table and do nothing
    // in the cards: one controller, three answers. Now the controller decides for all three.
    const { table, row, tree, cards } = views('silent');
    for (const [name, markup] of Object.entries({ table, tree, cards })) {
      expect(
        markup,
        `${name} shows a reason for a row its controller leaves enabled`,
      ).not.toContain(REASON);
    }
    expect(refused(row('b')), 'the table refuses a row its controller leaves enabled').toBe(0);
  });
});
