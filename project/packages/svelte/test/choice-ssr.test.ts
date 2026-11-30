import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import {
  choiceMatchRanges,
  createOptionKeys,
  filterEntries,
  flattenOptions,
} from '../src/lib/choice/options.js';
import Probe, { type Control } from './ChoiceProbe.svelte';

// The choice controls on the server: each claims its FormField's label, description and
// invalid state on its one combobox, and refuses to render without a field; and the option
// contract's filtering and identity rules.

const CONTROLS: Control[] = ['Select', 'Multiselect', 'Autosuggest'];
const tag = (markup: string) => /<[^>]*role="combobox"[^>]*>/.exec(markup)?.[0] ?? '';
const attr = (markup: string, name: string) => new RegExp(` ${name}="([^"]*)"`).exec(markup)?.[1];

describe('the choice controls and the field contract', () => {
  it.each(CONTROLS)('%s names, describes and invalidates its combobox by its field', (control) => {
    const markup = render(Probe, { props: { control } }).body;
    const combobox = tag(markup);
    const id = attr(combobox, 'id');
    const label = attr(new RegExp(`<label[^>]*for="${id}"[^>]*>`).exec(markup)?.[0] ?? '', 'id');
    expect(label).toBeDefined();
    if (control !== 'Autosuggest') {
      expect(attr(combobox, 'aria-labelledby')).toBe(label);
    }
    const described = (attr(combobox, 'aria-describedby') ?? '').split(' ').filter(Boolean);
    expect(described.length).toBeGreaterThan(0);
    expect(attr(combobox, 'aria-invalid')).toBe('true');
  });

  it('keeps supplied Autosuggest options available while a continuation loads', () => {
    const markup = render(Probe, {
      props: { control: 'Autosuggest', status: 'loading-more' },
    }).body;
    expect(markup).toMatch(/role="status"[\s\S]*Loading more options/);
    expect(markup).toMatch(/role="option"[^>]*data-value="eu"/);
    expect(markup).not.toContain('Use eur');
    expect(markup).not.toContain('aria-busy="true"');
  });

  it.each(CONTROLS)('%s refuses to render outside a FormField', (control) => {
    expect(() => render(Probe, { props: { control, bare: true } }).body).toThrow(
      `${control} must be inside a FormField`,
    );
  });
});

describe('the option contract', () => {
  const entries = [
    { value: 'a', label: 'Alpha', description: 'First' },
    {
      label: 'Group',
      options: [
        { value: 'b', label: 'Beta' },
        { value: 'c', label: 'Gamma', description: 'beta release' },
      ],
    },
    { label: 'Empty after filtering', options: [{ value: 'd', label: 'Delta' }] },
  ];

  it('filters on label or description and drops a group left empty', () => {
    expect(filterEntries(entries, 'BETA')).toEqual([
      { label: 'Group', options: [entries[1]!.options![0], entries[1]!.options![1]] },
    ]);
  });

  it('maps folded matches back to the original graphemes', () => {
    const label = '😀 Café / CAFE\u0301';
    const ranges = choiceMatchRanges(label, ' cafe ');
    expect(ranges).toEqual([
      [3, 7],
      [10, 15],
    ]);
    expect(ranges.map(([start, end]) => label.slice(start, end))).toEqual(['Café', 'CAFE\u0301']);
    expect(choiceMatchRanges('oﬃce', 'f')).toEqual([[1, 2]]);
    expect(choiceMatchRanges('ΟΣ', 'ος')).toEqual([[0, 2]]);
    expect(choiceMatchRanges(label, '\u0301')).toEqual([]);
    expect(choiceMatchRanges(label, 'absent')).toEqual([]);
    const accented = { value: 'accented', label: 'Café' };
    expect(filterEntries([accented], 'CAFE')).toEqual([accented]);
  });

  it('refuses two options with one value, whatever their labels', () => {
    expect(() =>
      flattenOptions([
        { value: 'x', label: 'One' },
        { label: 'Group', options: [{ value: 'x', label: 'Two' }] },
      ]),
    ).toThrow('Two options share the value "x"');
  });

  it('delegates page keys to the list and leaves them to a text field without edges', () => {
    const count = flattenOptions(entries).length;
    const { move } = createOptionKeys();
    const requests: [number, -1 | 1][] = [];
    const pageTarget = (index: number, direction: -1 | 1) => {
      requests.push([index, direction]);
      return direction === 1 ? 2 : 0;
    };
    expect(move('PageDown', -1, count, true, pageTarget)).toBe(2);
    expect(move('PageUp', 2, count, true, pageTarget)).toBe(0);
    expect(move('PageDown', 0, count, false, pageTarget)).toBeUndefined();
    expect(move('PageUp', 2, count, false, pageTarget)).toBeUndefined();
    expect(requests).toEqual([
      [-1, 1],
      [2, -1],
    ]);
  });
});
