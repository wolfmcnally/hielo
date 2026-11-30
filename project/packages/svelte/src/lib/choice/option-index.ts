import type { ChoiceOption } from './options.js';

/** Display positions keyed by exact value. The caller has already checked for duplicates. */
export function indexOptionValues(options: readonly ChoiceOption[]): ReadonlyMap<string, number> {
  const positions = new Map<string, number>();
  options.forEach((option, index) => positions.set(option.value, index));
  return positions;
}

/** The first supplied value in display order, regardless of the order of selection. */
export function firstOptionIndex(
  positions: ReadonlyMap<string, number>,
  values: readonly string[],
): number | undefined {
  let first: number | undefined;
  for (const value of values) {
    const index = positions.get(value);
    if (index !== undefined && (first === undefined || index < first)) {
      first = index;
    }
  }
  return first;
}

interface PrefixNode {
  children: Map<string, PrefixNode>;
  positions: number[];
}

export type OptionPrefixLookup = (prefix: string, start: number) => number | undefined;

/** Index normalized labels once per revision. Positions at each prefix follow display order. */
export function indexOptionLabels(options: readonly ChoiceOption[]): OptionPrefixLookup {
  const root = new Map<string, PrefixNode>();
  options.forEach((option, index) => {
    const label = option.label.trim().toLocaleLowerCase();
    let children = root;
    for (let offset = 0; offset < label.length; offset += 1) {
      const character = label[offset]!;
      let node = children.get(character);
      if (node === undefined) {
        node = { children: new Map(), positions: [] };
        children.set(character, node);
      }
      node.positions.push(index);
      children = node.children;
    }
  });

  return (prefix, start) => {
    let children = root;
    let node: PrefixNode | undefined;
    for (let offset = 0; offset < prefix.length; offset += 1) {
      node = children.get(prefix[offset]!);
      if (node === undefined) return undefined;
      children = node.children;
    }
    if (node === undefined) return undefined;

    const positions = node.positions;
    let low = 0;
    let high = positions.length;
    while (low < high) {
      const middle = low + Math.floor((high - low) / 2);
      if (positions[middle]! < start) low = middle + 1;
      else high = middle;
    }
    return positions[low] ?? positions[0];
  };
}

export function createOptionTypeahead(lookup: () => OptionPrefixLookup, now = () => Date.now()) {
  let prefix = '';
  let last = -Infinity;
  return (key: string, index: number): number | undefined => {
    if (key.length !== 1 || key === ' ') return undefined;
    const time = now();
    const typed = key.toLocaleLowerCase();
    prefix = time - last > 500 ? typed : prefix + typed;
    last = time;
    // As in core typeahead, a growing prefix can keep the current item. A single character
    // (including repeats) starts after it. Disabled choices stay reachable for their reasons.
    const repeated = prefix.length > 1 && [...prefix].every((character) => character === typed);
    const needle = repeated ? typed : prefix;
    return lookup()(needle, index < 0 ? 0 : index + (needle.length > 1 ? 0 : 1));
  };
}
