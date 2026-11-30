/**
 * Filterable properties and the phrases that build filter chips from them: one home for the
 * operators, their words and symbols, how a typed phrase reads, and how a value is resolved,
 * shared by the property filter's input and its token form.
 */
import {
  chipsToFilter,
  chipValue,
  type ChipValueKind,
  type FilterChip,
  type FilterExpression,
  type FilterJoin,
} from '@wolfmcnally/hielo-core';

import type { ChoiceRequest } from '../choice/requests.js';
import type { Formatters } from '../locale/format.js';
import type { HieloMessages } from '../locale/messages.js';
import type { ResourceCollection } from '../state/collection.svelte.js';
import { firstPage, withoutParts } from '../query/query.js';

export type FilterOperator = FilterChip['operator'];

/** The property filter's catalogue group: its texts and each operator's words, by operator. */
export type FilterWords = HieloMessages['propertyFilter'];

/** One choice of a property's value: the value compared and the text shown. */
export interface FilterOption {
  readonly value: string;
  readonly label: string;
}

export interface FilterOptionRequest extends ChoiceRequest {
  readonly property: string;
  readonly operator: FilterOperator;
}

export interface FilterOptionPage {
  readonly options: readonly FilterOption[];
  readonly nextCursor?: string;
}

/** Validate typed operands before they can reach suggestion rendering or token creation. */
export function validateFilterOptionPage(page: FilterOptionPage, limit: number): FilterOptionPage {
  if (!Array.isArray(page?.options)) {
    throw new TypeError('The property suggestion provider did not return options.');
  }
  if (page.options.length > limit) {
    throw new RangeError('The property suggestion provider exceeded the requested limit.');
  }
  return {
    options: page.options.map((option) => {
      if (typeof option?.value !== 'string' || typeof option.label !== 'string') {
        throw new TypeError('Property suggestions require string values and labels.');
      }
      return { value: option.value, label: option.label };
    }),
    ...(page.nextCursor === undefined ? {} : { nextCursor: page.nextCursor }),
  };
}

/** A property the user may filter on. Labels are unique within one list of properties. */
export interface FilterProperty {
  readonly property: string;
  readonly label: string;
  readonly kind: ChipValueKind;
  /** The choices of an `option` property. */
  readonly options?: readonly FilterOption[] | undefined;
  readonly operators?: readonly FilterOperator[] | undefined;
  /**
   * Suggested values of a `text` property as the user types, for example from a remote
   * source. Requests wait for a pause in typing, and a newer request aborts an older one.
   */
  readonly loadOptions?:
    ((request: FilterOptionRequest, signal: AbortSignal) => Promise<FilterOptionPage>) | undefined;
}

export const DEFAULT_OPERATORS: Record<ChipValueKind, readonly FilterOperator[]> = {
  text: ['=', '!=', 'contains'],
  number: ['=', '!=', '<', '<=', '>', '>='],
  option: ['=', '!='],
};

/** Every operator, in the fixed order that settles operators sharing the same words. */
const ALL_OPERATORS: readonly FilterOperator[] = ['=', '!=', '<', '<=', '>', '>=', 'contains'];

/** The symbol typed for each operator, and written when an operator is chosen. */
export const OPERATOR_SYMBOL: Record<FilterOperator, string> = {
  '=': '=',
  '!=': '!=',
  '<': '<',
  '<=': '<=',
  '>': '>',
  '>=': '>=',
  contains: ':',
};

export function operatorsOf(property: FilterProperty): readonly FilterOperator[] {
  return property.operators ?? DEFAULT_OPERATORS[property.kind];
}

/**
 * A chip as it reads: property, operator words and value, with an option's label and a number
 * formatted for display (the edit form keeps the raw value).
 */
export function describeChip(
  chip: FilterChip,
  properties: readonly FilterProperty[],
  words: FilterWords,
  format?: Formatters,
): string {
  const declared = properties.find((p) => p.property === chip.property);
  const value =
    declared?.options?.find((option) => option.value === chip.value)?.label ??
    (typeof chip.value === 'number' && format !== undefined
      ? format.number(chip.value)
      : String(chip.value));
  return words.describe({
    property: declared?.label ?? chip.property,
    operator: words[chip.operator],
    value,
  });
}

/**
 * Whether the token form can show a chip exactly: its property is declared, offers its
 * operator, and holds a value of its kind (one of its options, for an option property).
 */
export function representable(chip: FilterChip, properties: readonly FilterProperty[]): boolean {
  const declared = properties.find((p) => p.property === chip.property);
  if (declared === undefined || !operatorsOf(declared).includes(chip.operator)) {
    return false;
  }
  switch (declared.kind) {
    case 'number':
      return typeof chip.value === 'number';
    case 'option':
      return (declared.options ?? []).some((option) => option.value === chip.value);
    default:
      // An empty text value cannot be entered, so the form could not keep it.
      return typeof chip.value === 'string' && chip.value !== '';
  }
}

export type Resolved =
  | { readonly value: string | number; readonly reason?: undefined }
  | { readonly value?: undefined; readonly reason: string };

/**
 * Text in lower case for the locale, one character at a time and keeping its length, so a
 * position found in the folded text is the same position in the typed text. A character whose
 * lower case would change the length (such as İ outside Turkish) is kept as typed.
 */
export function fold(text: string, locale: string): string {
  let folded = '';
  for (const character of text) {
    const lower = character.toLocaleLowerCase(locale);
    folded += lower.length === character.length ? lower : character;
  }
  return folded;
}

/**
 * The option whose label or value the text names, ignoring case for the locale and
 * surrounding spaces.
 */
export function namedOption(
  options: readonly FilterOption[],
  text: string,
  locale: string,
): FilterOption | undefined {
  const wanted = fold(text.trim(), locale);
  return (
    options.find((o) => fold(o.label, locale) === wanted) ??
    options.find((o) => fold(o.value, locale) === wanted)
  );
}

/**
 * The other properties whose label the typed text is still a prefix of ("Size" while typing
 * toward "Size in bytes"), ignoring case for the locale exactly as `readPhrase` does, so a label
 * is offered only when typing on would be read as it.
 */
export function longerProperties(
  properties: readonly FilterProperty[],
  current: FilterProperty,
  text: string,
  locale: string,
): FilterProperty[] {
  const typed = fold(text.trim(), locale);
  return properties.filter((p) => p !== current && fold(p.label, locale).startsWith(typed));
}

/**
 * Whether an option's label or value contains the typed value, ignoring case for the locale as
 * `namedOption` does, so a suggestion and the option the text names never disagree.
 */
export function optionMatches(option: FilterOption, value: string, locale: string): boolean {
  const wanted = fold(value, locale);
  return fold(option.label, locale).includes(wanted) || fold(option.value, locale).includes(wanted);
}

/**
 * The value a property compares for entered text: a finite number for a number property; for
 * an option property the raw value of the option the text names; for a text property the raw
 * value of a suggested option the text names (`suggested`, from `loadOptions`), otherwise the
 * trimmed text. Typing a suggestion's label and choosing it give the same value.
 */
export function resolveValue(
  property: FilterProperty,
  text: string,
  suggested: readonly FilterOption[],
  words: FilterWords,
  locale: string,
): Resolved {
  if (property.kind === 'number') {
    const value = chipValue('number', text);
    return value === undefined ? { reason: words.enterNumber } : { value };
  }
  if (property.kind === 'option') {
    const option = namedOption(property.options ?? [], text, locale);
    return option === undefined ? { reason: words.chooseOption } : { value: option.value };
  }
  const named = namedOption(suggested, text, locale);
  if (named !== undefined) {
    return { value: named.value };
  }
  const trimmed = text.trim();
  return trimmed === '' ? { reason: words.enterValue } : { value: trimmed };
}

/** How far a typed phrase has got. */
export type PhraseStep =
  | {
      readonly step: 'property';
      readonly text: string;
      readonly matches: readonly FilterProperty[];
    }
  | {
      readonly step: 'operator';
      readonly property: FilterProperty;
      /** Operators the rest of the text could still become. */
      readonly operators: readonly FilterOperator[];
      /** The longest complete operator at the start of the rest, and the value after it. */
      readonly complete?: { readonly operator: FilterOperator; readonly value: string };
      /** A complete operator the property does not offer, so the phrase cannot commit. */
      readonly unoffered?: FilterOperator;
    };

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const spacesIn = /\s+/;

// Each operator's words for a catalogue, matched literally against folded text, with any run
// of spaces between them, followed by a space or the end. Built once per catalogue group and
// locale.
const matchers = new WeakMap<FilterWords, Map<string, Record<FilterOperator, RegExp>>>();
function wordMatchers(words: FilterWords, locale: string): Record<FilterOperator, RegExp> {
  let byLocale = matchers.get(words);
  if (byLocale === undefined) {
    byLocale = new Map();
    matchers.set(words, byLocale);
  }
  let found = byLocale.get(locale);
  if (found === undefined) {
    found = Object.fromEntries(
      ALL_OPERATORS.map((operator) => [
        operator,
        new RegExp(
          `^${fold(words[operator].trim(), locale).split(spacesIn).map(escaped).join('\\s+')}(?=\\s|$)`,
        ),
      ]),
    ) as Record<FilterOperator, RegExp>;
    byLocale.set(locale, found);
  }
  return found;
}

const OPERATOR_START = /^[\s=!<>:]/;

/**
 * Reads a typed phrase such as `Size in bytes >= 1000` or `Type is not csv`, ignoring case (for
 * the locale) and extra spaces: first a property label (the longest that the text starts with, followed by a
 * space, an operator symbol or the end), then an operator by symbol or by words, then the
 * value. Words need a following space or the end, so `is notes` is `is` then `notes`, while
 * `is n` still offers `is not`.
 */
export function readPhrase(
  text: string,
  properties: readonly FilterProperty[],
  words: FilterWords,
  locale: string,
): PhraseStep {
  const typed = text.trimStart();
  const lower = fold(typed, locale);
  let property: FilterProperty | undefined;
  for (const candidate of properties) {
    const label = fold(candidate.label, locale);
    const after = lower.slice(label.length);
    if (
      lower.startsWith(label) &&
      (after === '' || OPERATOR_START.test(after)) &&
      (property === undefined || label.length > property.label.length)
    ) {
      property = candidate;
    }
  }
  if (property === undefined) {
    const wanted = lower.trim();
    const matches = properties.filter((p) => fold(p.label, locale).includes(wanted));
    const starting = matches.filter((p) => fold(p.label, locale).startsWith(wanted));
    return {
      step: 'property',
      text: typed.trim(),
      matches: [...starting, ...matches.filter((p) => !starting.includes(p))],
    };
  }
  const rest = typed.slice(property.label.length).trimStart();
  const restLower = fold(rest, locale);
  const spaced = restLower.replace(/\s+/g, ' ');
  const offered = operatorsOf(property);
  const operators = offered.filter(
    (operator) =>
      OPERATOR_SYMBOL[operator].startsWith(spaced) ||
      fold(words[operator].trim(), locale).replace(/\s+/g, ' ').startsWith(spaced),
  );
  const matching = wordMatchers(words, locale);
  // The longest complete operator of the whole grammar, so a typo or an operator the property
  // does not offer is never read as a shorter one ("<=" as "<", "is not" as "is").
  let complete: { operator: FilterOperator; length: number } | undefined;
  for (const operator of ALL_OPERATORS) {
    const symbol = OPERATOR_SYMBOL[operator];
    const length = Math.max(
      restLower.startsWith(symbol) ? symbol.length : 0,
      matching[operator].exec(restLower)?.[0].length ?? 0,
    );
    if (length > 0 && (complete === undefined || length > complete.length)) {
      complete = { operator, length };
    }
  }
  if (complete !== undefined && !offered.includes(complete.operator)) {
    return { step: 'operator', property, operators, unoffered: complete.operator };
  }
  return {
    step: 'operator',
    property,
    operators,
    ...(complete === undefined
      ? {}
      : {
          complete: { operator: complete.operator, value: rest.slice(complete.length).trim() },
        }),
  };
}

/** The canonical phrase for a property and, optionally, an operator, ready for a value. */
export function phraseFor(property: FilterProperty, operator?: FilterOperator): string {
  return operator === undefined
    ? `${property.label} `
    : `${property.label} ${OPERATOR_SYMBOL[operator]} `;
}

export type Commit =
  | { readonly chip: FilterChip; readonly reason?: undefined }
  | { readonly chip?: undefined; readonly reason: string };

/**
 * The chip a phrase commits, or why it cannot commit yet; `suggested` are the values
 * `loadOptions` gave for the phrase's value.
 */
export function committable(
  step: PhraseStep,
  suggested: readonly FilterOption[],
  words: FilterWords,
  locale: string,
): Commit {
  if (step.step === 'property') {
    return { reason: words.chooseProperty };
  }
  if (step.unoffered !== undefined) {
    return {
      reason: words.unoffered({ property: step.property.label, operator: words[step.unoffered] }),
    };
  }
  if (step.complete === undefined) {
    return { reason: words.chooseOperator };
  }
  const resolved = resolveValue(step.property, step.complete.value, suggested, words, locale);
  if (resolved.reason !== undefined) {
    return { reason: resolved.reason };
  }
  return {
    chip: {
      property: step.property.property,
      operator: step.complete.operator,
      value: resolved.value,
    },
  };
}

/**
 * What a filter change reports: what it did, worded in the current catalogue whenever
 * `describe` is called (so an announcement made once the result settles follows a catalogue
 * switch), and the filter it proposed.
 */
export type FilterChange = (describe: () => string, filter: FilterExpression | undefined) => void;

/** Proposes a collection's filter as chips with a join, from the first page; returns it. */
export function applyChips<T>(
  collection: ResourceCollection<T>,
  chips: readonly FilterChip[] | undefined,
  join: FilterJoin,
): FilterExpression | undefined {
  const rest = withoutParts(collection.query, 'filter');
  const filter = chips === undefined ? undefined : chipsToFilter(chips, join);
  collection.setQuery(firstPage(filter === undefined ? rest : { ...rest, filter }));
  return filter;
}
