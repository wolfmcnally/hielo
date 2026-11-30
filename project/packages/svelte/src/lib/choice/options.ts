// The option contract behind OptionList, Select, Multiselect and Autosuggest: an option's
// identity (its exact value, never its label), grouping, secondary text and disabled reason, and
// the key model that moves the active option of a list. It imports none of the controls.
import { nextRovingIndex, normalizeText } from '@wolfmcnally/hielo-core';

import { createOptionTypeahead, type OptionPrefixLookup } from './option-index.js';

/** One option. Its `value` is its identity; labels may repeat, disambiguated by description. */
export interface ChoiceOption {
  value: string;
  label: string;
  /** BCP 47 language tag for the option's text. Omit to inherit the surrounding language. */
  lang?: string | undefined;
  /** Secondary text under the label. */
  description?: string | undefined;
  disabled?: boolean | undefined;
  /** Why the option is unavailable, shown in place of its description. */
  disabledReason?: string | undefined;
}

/** Options under a heading, such as "Recently used". */
export interface ChoiceGroup {
  label: string;
  options: readonly ChoiceOption[];
}

export type ChoiceEntry = ChoiceOption | ChoiceGroup;

/** Where a list's options come from while it is not showing them. */
export type ChoiceStatus = 'loading' | 'error' | undefined;

/** A choice popup can continue showing the accepted choices while more load. */
export type PickerStatus = ChoiceStatus | 'loading-more';

export function isChoiceGroup(entry: ChoiceEntry): entry is ChoiceGroup {
  return 'options' in entry;
}

/** The options in display order. Throws on a repeated value: identity must be exact. */
export function flattenOptions(entries: readonly ChoiceEntry[]): ChoiceOption[] {
  const options = entries.flatMap((entry) => (isChoiceGroup(entry) ? entry.options : [entry]));
  const seen = new Set<string>();
  for (const option of options) {
    if (seen.has(option.value)) {
      throw new Error(`Two options share the value "${option.value}"; values must be unique`);
    }
    seen.add(option.value);
  }
  return options;
}

/** A half-open range in the original label's UTF-16 offsets, for use with String.slice. */
export type ChoiceMatchRange = readonly [start: number, end: number];

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** Label matches in display order. Keep each original grapheme intact. */
export function choiceMatchRanges(label: string, query: string): ChoiceMatchRange[] {
  const needle = normalizeText(query.trim());
  if (needle === '') return [];
  const searchable = normalizeText(label);
  let match = searchable.indexOf(needle);
  if (match === -1) return [];

  // Fold the whole label for comparison so contextual lowercasing is preserved.
  // Map the resulting offsets back to graphemes, including decompositions that expand.
  const offsets: ChoiceMatchRange[] = [];
  for (const { segment, index } of graphemes.segment(label)) {
    const range: ChoiceMatchRange = [index, index + segment.length];
    const width = normalizeText(segment).length;
    for (let unit = 0; unit < width; unit += 1) {
      offsets.push(range);
    }
  }

  const ranges: ChoiceMatchRange[] = [];
  while (match !== -1) {
    const start = offsets[match]![0];
    const end = offsets[match + needle.length - 1]![1];
    const previous = ranges.at(-1);
    if (previous && start < previous[1]) {
      ranges[ranges.length - 1] = [previous[0], end];
    } else {
      ranges.push([start, end]);
    }
    match = searchable.indexOf(needle, match + needle.length);
  }
  return ranges;
}

/** The entries whose label or description contains `text`, ignoring case and accents. */
export function filterEntries(entries: readonly ChoiceEntry[], text: string): ChoiceEntry[] {
  const query = normalizeText(text.trim());
  if (query === '') {
    return [...entries];
  }
  const matches = (option: ChoiceOption) =>
    normalizeText(option.label).includes(query) ||
    (option.description !== undefined && normalizeText(option.description).includes(query));
  return entries.flatMap((entry): ChoiceEntry[] => {
    if (!isChoiceGroup(entry)) {
      return matches(entry) ? [entry] : [];
    }
    const options = entry.options.filter(matches);
    return options.length > 0 ? [{ ...entry, options }] : [];
  });
}

/** The DOM id of the option at `index` in display order: positions, never caller values. */
export function optionId(base: string, index: number): string {
  return `${base}-option-${index}`;
}

export interface OptionKeys {
  /**
   * Returns the index the key makes active, or undefined for other keys. Navigation stops at
   * the ends and reaches disabled options. Without edges, a text field keeps Home, End and
   * page keys. Page keys use the listbox's geometry. Typeahead matches a typed label prefix.
   */
  move(
    key: string,
    index: number,
    count: number,
    edges?: boolean,
    pageTarget?: (index: number, direction: -1 | 1) => number | undefined,
  ): number | undefined;
}

export function createOptionKeys({
  typeahead,
}: { typeahead?: () => OptionPrefixLookup } = {}): OptionKeys {
  const find = typeahead && createOptionTypeahead(typeahead);
  return {
    move(key, index, count, edges = true, pageTarget) {
      if (count === 0) {
        return undefined;
      }
      const page = key === 'PageUp' || key === 'PageDown';
      if (!edges && (key === 'Home' || key === 'End' || page)) {
        return undefined;
      }
      if (page) {
        return pageTarget?.(index, key === 'PageDown' ? 1 : -1);
      }
      if (index < 0 && (key === 'ArrowUp' || key === 'ArrowDown')) {
        return key === 'ArrowDown' ? 0 : count - 1;
      }
      const next = nextRovingIndex({ key, index, count, orientation: 'vertical', wrap: false });
      return next ?? find?.(key, index);
    },
  };
}
