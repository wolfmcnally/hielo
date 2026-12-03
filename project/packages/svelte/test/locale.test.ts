import { describe, expect, it, vi } from 'vitest';

import { UnsupportedQueryError } from '@wolfmcnally/hielo-core';

import { createFormatters } from '../src/lib/locale/format';
import {
  englishMessages,
  mergeMessages,
  pseudoMessages,
  type HieloMessages,
} from '../src/lib/locale/messages';
import { errorText } from '../src/lib/views/state-views';

// Every entry, called with sample values when it is a function.
function everyEntry(messages: HieloMessages): [string, string][] {
  const values = {
    count: 2,
    countText: '2',
    positionText: '3',
    totalText: '4',
    label: 'label-x',
    name: 'name-x',
    column: 'column-x',
    filter: 'filter-x',
    join: 'join-x',
    value: 'value-x',
    property: 'property-x',
    operator: 'operator-x',
    symbol: '=',
    words: 'words-x',
    reason: 'reason-x',
    what: 'what-x',
    target: 'target-x',
    message: 'message-x',
    action: 'action-x',
    rules: 'rules-x',
    rule: 'rule-x',
    direction: 'direction-x',
    widthText: '120',
    pageText: '5',
    first: 'first-x',
    second: 'second-x',
    text: 'text-x',
  };
  return Object.entries(messages).flatMap(([group, entries]) =>
    Object.entries(entries as Record<string, unknown>).map(([key, entry]): [string, string] => [
      `${group}.${key}`,
      typeof entry === 'function' ? (entry as (v: typeof values) => string)(values) : String(entry),
    ]),
  );
}

describe('the message catalogue', () => {
  it('merges an input over its base group by group, leaving other entries alone', () => {
    const merged = mergeMessages(englishMessages, {
      states: { retry: 'Erneut versuchen' },
      dialogs: { close: 'Schließen' },
    });
    expect(merged.states.retry).toBe('Erneut versuchen');
    expect(merged.states.loading, 'a sibling entry was lost').toBe('Loading');
    expect(merged.dialogs.close).toBe('Schließen');
    expect(merged.table, 'an untouched group changed').toBe(englishMessages.table);
    // A nested provider merges over its parent's result, not over English.
    const nested = mergeMessages(merged, { states: { loading: 'Lädt' } });
    expect([nested.states.retry, nested.states.loading]).toEqual(['Erneut versuchen', 'Lädt']);
  });

  it('marks every entry of the pseudo catalogue, keeping interpolated values unmarked', () => {
    const outside = (text: string) => text.replace(/⟦[^⟧]*⟧/g, '');
    for (const [key, text] of everyEntry(pseudoMessages())) {
      // Only the values passed in may remain outside marks.
      const rest = outside(text).replace(/[a-z]+-x|\d+|=/g, '');
      expect(rest.trim(), `${key} has unmarked text: ${text}`).toBe('');
      expect(text, `${key} has no mark`).toMatch(/⟦/);
    }
  });

  it('leaves a value that bypassed the catalogue visible in a pseudo message', () => {
    const pseudo = pseudoMessages();
    const text = pseudo.sorting.sortedBy({ rules: 'Name, ascending' });
    expect(text, 'an untranslated argument was hidden inside a mark').toBe(
      '⟦Sorted by ⟧Name, ascending',
    );
  });

  it('preserves the relative unit used to select a translated message', () => {
    const translated = mergeMessages(englishMessages, {
      dates: {
        last: ({ countText, unit }) => {
          const words = unit === 'hour' ? 'passenger hours' : 'passenger days';
          return `${countText} ${words}`;
        },
      },
    });
    expect(
      pseudoMessages(translated).dates.last({ count: 2, countText: '٢', unit: 'hour' }),
      'pseudo preserves the relative unit discriminator and the formatted count',
    ).toBe('٢⟦ passenger hours⟧');
  });
});

describe('locale formatting', () => {
  it('formats numbers and dates for the locale, in UTC, keeping fractional digits', () => {
    const de = createFormatters('de-DE');
    expect(de.number(1234567.891)).toBe('1.234.567,891');
    const date = new Date(Date.UTC(2026, 10, 30, 23, 30));
    expect(de.date(date), 'the date did not stay in UTC').toBe('30.11.2026, 23:30');
    expect(createFormatters('en-US').number(0.125)).toBe('0.125');
  });

  it("shows the locale's digits for a count of one, as for any other count", () => {
    const ar = createFormatters('ar-EG');
    const one = englishMessages.states.resources({ count: 1, countText: ar.number(1) });
    expect(one, 'a count of one bypassed the locale').toBe(`${ar.number(1)} resource`);
    expect(ar.number(1), 'the sample locale writes one as 1').not.toBe('1');
  });

  it('passes a mixed-case value through a message, as the pseudo catalogue does', () => {
    const values = { column: 'Size', reason: 'Stays with its group' };
    expect(englishMessages.preferences.refused(values)).toBe('Size: Stays with its group');
    expect(pseudoMessages().preferences.refused(values), 'pseudo changed a value').toBe(
      'Size⟦: ⟧Stays with its group',
    );
  });

  it('shows an invalid date as nothing, and other values as text', () => {
    const en = createFormatters('en-US');
    expect(en.value(new Date(Number.NaN)), 'an invalid date broke formatting').toBe('');
    expect(en.value('report.csv')).toBe('report.csv');
    expect(en.value(null)).toBe('');
    expect(en.value(Number.POSITIVE_INFINITY)).toBe('Infinity');
  });

  it('constructs Intl formatters lazily on first use and caps the locale cache', () => {
    const numberSpy = vi.spyOn(Intl, 'NumberFormat');
    const dateSpy = vi.spyOn(Intl, 'DateTimeFormat');
    try {
      const lazy = createFormatters('fr-CA');
      expect(numberSpy).not.toHaveBeenCalled();
      expect(dateSpy).not.toHaveBeenCalled();
      expect(lazy.number(12)).toBe('12');
      expect(numberSpy).toHaveBeenCalledTimes(1);
      expect(dateSpy).not.toHaveBeenCalled();
      // Evict older entries beyond the 32-locale cap without error.
      const first = createFormatters('en-AU');
      for (let i = 0; i < 40; i += 1) {
        createFormatters(`en-US-u-nu-latn-${i}`);
      }
      expect(createFormatters('en-AU')).not.toBe(first);
    } finally {
      numberSpy.mockRestore();
      dateSpy.mockRestore();
    }
  });
});

describe('failure text', () => {
  it('says a refused query part in the catalogue, an application error in its own words', () => {
    const states = pseudoMessages().states;
    expect(errorText(new UnsupportedQueryError('sort', 'no sorting'), states)).toBe(
      states.unsupportedSort,
    );
    expect(states.unsupportedSort, 'the refusal is not in the catalogue').toMatch(/^⟦.*⟧$/);
    expect(errorText(new Error('Index offline'), states)).toBe('Index offline');
    expect(errorText('broken', states), 'a thrown non-error had no text').toBe(states.loadFailed);
  });
});
