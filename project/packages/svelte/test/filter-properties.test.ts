import { describe, expect, it } from 'vitest';

import {
  committable,
  longerProperties,
  namedOption,
  optionMatches,
  readPhrase,
  representable,
  resolveValue,
  validateFilterOptionPage,
  type FilterOptionPage,
  type FilterProperty,
} from '../src/lib/table/filter-properties';
import { englishMessages } from '../src/lib/locale/messages';

const words = englishMessages.propertyFilter;
const locale = 'en-US';

const properties: FilterProperty[] = [
  { property: 'size', label: 'Size', kind: 'number' },
  { property: 'bytes', label: 'Size in bytes', kind: 'number' },
  { property: 'name', label: 'Name', kind: 'text' },
  {
    property: 'readingState',
    label: 'Reading state',
    kind: 'option',
    options: [
      { value: 'RAW', label: 'Raw' },
      { value: 'DEEP_FROZEN', label: 'Deep-frozen' },
    ],
  },
  { property: 'other', label: 'name', kind: 'number' },
];

const chipOf = (text: string) =>
  committable(readPhrase(text, properties, words, locale), [], words, locale);

describe('locale-aware operator words', () => {
  it('folds case for the locale, so a Turkish capital I reads as a dotless ı', () => {
    const turkish = { ...words, contains: 'ılık' };
    const read = (at: string) =>
      committable(readPhrase('Name ILIK rapor', properties, turkish, at), [], turkish, at).chip;
    expect(read('tr-TR')?.operator, 'tr-TR did not fold I to ı').toBe('contains');
    expect(read('tr-TR')?.value).toBe('rapor');
    expect(read('en-US')?.operator, 'en-US folded I to ı').toBeUndefined();
  });

  it('suggests a longer label or an option only where the reader would recognise it', () => {
    // Suggestions once lower-cased without the locale while the reader folded with it, so under
    // Turkish casing the list offered what typing on could never name.
    const size: FilterProperty = { property: 'size', label: 'Size', kind: 'number' };
    const bytes: FilterProperty = { property: 'bytes', label: 'SIZE IN BYTES', kind: 'number' };
    const labels = (text: string, at: string) =>
      longerProperties([size, bytes], size, text, at).map((p) => p.label);
    expect(labels('size', 'en-US')).toEqual(['SIZE IN BYTES']);
    expect(labels('size', 'tr-TR'), 'tr-TR offered a label with a dotless ı').toEqual([]);
    expect(labels('sıze', 'tr-TR')).toEqual(['SIZE IN BYTES']);

    const option = { value: 'idx', label: 'INDEX' };
    for (const at of ['en-US', 'tr-TR']) {
      expect(optionMatches(option, 'index', at), `suggestion and name disagree in ${at}`).toBe(
        namedOption([option], 'index', at) === option,
      );
    }
    expect(optionMatches(option, 'ID', 'en-US'), 'the raw value is not matched').toBe(true);
  });
});

describe('readPhrase', () => {
  it('takes the longest label the text starts with', () => {
    expect(chipOf('Size in bytes >= 1000').chip, 'a prefix label took the phrase').toEqual({
      property: 'bytes',
      operator: '>=',
      value: 1000,
    });
    expect(chipOf('size<5').chip).toEqual({ property: 'size', operator: '<', value: 5 });
  });

  it('reads operator words whole, and offers a longer operator while it is typed', () => {
    expect(chipOf('Name is not report').chip?.operator, '"is" won over "is not"').toBe('!=');
    expect(chipOf('Name is notes').chip, '"is notes" lost its value').toEqual({
      property: 'name',
      operator: '=',
      value: 'notes',
    });
    const partial = readPhrase('Name is n', properties, words, locale);
    expect(partial.step === 'operator' && partial.operators, 'is not was not offered').toEqual([
      '!=',
    ]);
    expect(partial.step === 'operator' && partial.complete).toEqual({ operator: '=', value: 'n' });
  });

  it('reads a chosen canonical spelling as the operator it names', () => {
    expect(chipOf('Name = not available').chip, 'a value starting with not changed it').toEqual({
      property: 'name',
      operator: '=',
      value: 'not available',
    });
    expect(chipOf('Name : rep').chip?.operator).toBe('contains');
    expect(chipOf('Name contains rep').chip?.operator).toBe('contains');
  });

  it('offers only the operators of the property', () => {
    const step = readPhrase('Reading state ', properties, words, locale);
    expect(step.step === 'operator' && step.operators).toEqual(['=', '!=']);
    expect(chipOf('Reading state < Raw').reason).toBe('Reading state has no “less than”');
  });

  it('gives the reason a phrase cannot commit', () => {
    expect(chipOf('report').reason, 'free text became a token').toBe('Choose a property');
    expect(chipOf('Size >= 12kb').reason).toBe('Enter a number');
    expect(chipOf('Reading state = Archive').reason).toBe('Choose one of the options');
    expect(chipOf('Name =   ').reason).toBe('Enter a value');
  });

  it('resolves to the first declared of two equal labels', () => {
    expect(chipOf('NAME = x').chip?.property).toBe('name');
  });
});

describe('operators outside a property or typed loosely', () => {
  const limited: FilterProperty[] = [
    { property: 'name', label: 'Name', kind: 'text', operators: ['=', '<'] },
  ];
  const limitedChip = (text: string) =>
    committable(readPhrase(text, limited, words, locale), [], words, locale);

  it('refuses an operator the property does not offer instead of reading a shorter one', () => {
    expect(limitedChip('Name is not report').reason, 'is not was read as is').toBe(
      'Name has no “is not”',
    );
    expect(limitedChip('Name <=report').reason, '<= was read as <').toBe('Name has no “at most”');
  });

  it('reads operator words across extra spaces', () => {
    expect(chipOf('Name is   not report').chip, 'extra spaces turned is not into is').toEqual({
      property: 'name',
      operator: '!=',
      value: 'report',
    });
  });
});

describe('suggested values', () => {
  const suggested = [{ value: 'report-001.csv', label: 'Quarterly report' }];

  it('commits a typed suggestion label as the value choosing it gives', () => {
    const step = readPhrase('Name = quarterly report', properties, words, locale);
    expect(
      committable(step, suggested, words, locale).chip?.value,
      'typing and choosing disagree',
    ).toBe('report-001.csv');
    expect(committable(step, [], words, locale).chip?.value).toBe('quarterly report');
  });
});

describe('resolveValue', () => {
  it('resolves an option label or value to the value, ignoring case', () => {
    const storage = properties[3]!;
    expect(
      resolveValue(storage, ' deep-frozen ', [], words, locale).value,
      'a label was not resolved',
    ).toBe('DEEP_FROZEN');
    expect(resolveValue(storage, 'raw', [], words, locale).value).toBe('RAW');
  });
});

describe('representable', () => {
  it('refuses a chip whose property, operator or option the form cannot show', () => {
    expect(
      representable({ property: 'readingState', operator: '=', value: 'RAW' }, properties),
    ).toBe(true);
    expect(representable({ property: 'owner', operator: '=', value: 'x' }, properties)).toBe(false);
    expect(
      representable({ property: 'readingState', operator: '<', value: 'RAW' }, properties),
    ).toBe(false);
    expect(
      representable({ property: 'readingState', operator: '=', value: 'COLD' }, properties),
    ).toBe(false);
    expect(representable({ property: 'size', operator: '=', value: '5' }, properties)).toBe(false);
  });
});

describe('property suggestion page validation', () => {
  it('rejects malformed typed operands before forwarding the page', () => {
    const malformed = [{ value: 4, label: 'four' }, { value: 'four', label: 4 }, null];
    for (const option of malformed) {
      const page = { options: [option] } as unknown as FilterOptionPage;
      expect(() => validateFilterOptionPage(page, 2)).toThrow(
        'Property suggestions require string values and labels.',
      );
    }
  });

  it('bounds the page and retains only the value and label fields', () => {
    const page = {
      options: [{ value: 'same', label: 'first', options: [] }],
      nextCursor: 'opaque',
    };
    expect(() => validateFilterOptionPage(page, 0)).toThrow(RangeError);
    expect(validateFilterOptionPage(page, 1)).toEqual({
      options: [{ value: 'same', label: 'first' }],
      nextCursor: 'opaque',
    });
  });
});
