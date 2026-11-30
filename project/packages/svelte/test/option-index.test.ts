import { createTypeahead } from '@wolfmcnally/hielo-core';
import { expect, it } from 'vitest';

import {
  createOptionTypeahead,
  firstOptionIndex,
  indexOptionLabels,
  indexOptionValues,
} from '../src/lib/choice/option-index.js';

it('uses exact values and resolves a selection in the current display order', () => {
  const first = { value: 'EDGE', label: 'Same' };
  const second = { value: 'edge', label: 'Same' };
  const values = ['removed', 'edge', 'EDGE'];
  const original = indexOptionValues([first, second]);
  expect(original.get('EDGE')).toBe(0);
  expect(original.get('edge')).toBe(1);
  expect(firstOptionIndex(original, values)).toBe(0);

  const reordered = indexOptionValues([second, first]);
  expect(reordered.get('EDGE'), 'the active value follows the reordered option').toBe(1);
  expect(firstOptionIndex(reordered, ['EDGE', 'edge'])).toBe(0);

  const replacement = indexOptionValues([second]);
  expect(replacement.get('EDGE')).toBeUndefined();
  expect(firstOptionIndex(replacement, values)).toBe(0);
  expect(firstOptionIndex(replacement, ['EDGE'])).toBeUndefined();
});

it('preserves choice typeahead across time, cycles and option revisions', () => {
  let time = 0;
  let options = [
    { label: '  Delta ', value: 'd1', disabled: true },
    { label: 'Dusk', value: 'd2' },
    { label: 'Dune', value: 'd3' },
    { label: 'Delta', value: 'd4' },
  ];
  let lookup = indexOptionLabels(options);
  const match = createOptionTypeahead(
    () => lookup,
    () => time,
  );
  const baseline = createTypeahead({ now: () => time });

  function press(key: string, active: number) {
    const expected = baseline.match(
      key,
      options.map((option) => option.label),
      active,
    );
    const result = match(key, active);
    expect(result, `indexed typeahead matched the existing search for ${key}`).toBe(expected);
    return result;
  }

  expect(press('D', -1)).toBe(0);
  expect(press('d', 0)).toBe(1);
  expect(press('d', 3)).toBe(0);
  time = 501;
  expect(press('d', 0)).toBe(1);
  time += 500;
  expect(match(' ', 1)).toBeUndefined();
  expect(press('u', 1)).toBe(1);

  options = [options[2]!, options[0]!, { label: 'Ducky', value: 'new' }];
  lookup = indexOptionLabels(options);
  expect(press('n', 1)).toBe(0);
  expect(press('x', 0)).toBeUndefined();
  time += 501;
  expect(press('d', 1)).toBe(2);
});

it('reads labels once per revision even for misses and densely matching prefixes', () => {
  let reads = 0;
  const options = Array.from({ length: 4096 }, (_, index) => ({
    value: String(index),
    get label() {
      reads += 1;
      return index === 3072 ? 'Zebra' : 'Same';
    },
  }));
  const lookup = indexOptionLabels(options);
  expect(reads, 'the revision reads every label once').toBe(options.length);
  expect(lookup('z', 0)).toBe(3072);
  expect(lookup('s', 3072)).toBe(3073);
  expect(lookup('same', options.length)).toBe(0);
  expect(lookup('sand', 0)).toBeUndefined();
  expect(reads, 'lookups performed no label reads after indexing').toBe(options.length);
});
