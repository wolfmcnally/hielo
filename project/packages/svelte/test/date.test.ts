import { describe, expect, it } from 'vitest';

import {
  addMonths,
  clampDate,
  inDomain,
  monthWeeks,
  parseDate,
  parseMonth,
  parseTime,
  validDurations,
} from '../src/lib/date/date.js';

// The plain-date arithmetic beneath the date controls: what counts as a real date or time, and
// the weeks a month's grid shows.

describe('plain dates and times', () => {
  it('accepts only real dates and valid times, as written', () => {
    expect(parseDate('2024-02-29')).toBe('2024-02-29');
    expect(parseDate('2026-3-5')).toBe('2026-03-05');
    // Years below 100 stay as written, not 19xx.
    expect(parseDate('0099-12-31')).toBe('0099-12-31');
    for (const text of ['2026-02-30', '2025-02-29', '2026-13-01', '0000-01-01', '26-03-05']) {
      expect(parseDate(text)).toBeNull();
    }
    // A month: a four-digit year from 0001 and a month 1 to 12, trimmed, with no day.
    for (const [text, month] of [
      [' 0001-1 ', '0001-01'],
      ['2026-3', '2026-03'],
      ['9999-12', '9999-12'],
    ] as const) {
      expect(parseMonth(text), text).toBe(month);
    }
    const notMonths = [
      '2026-00',
      '2026-13',
      '0000-12',
      '10000-01',
      '26-03',
      '2026-03-05',
      '2026/03',
    ];
    expect(
      notMonths.filter((text) => parseMonth(text) !== null),
      'accepted as months',
    ).toEqual([]);
    expect(parseTime('00:00')).toBe('00:00');
    expect(parseTime('9:05')).toBe('09:05');
    expect(parseTime('23:59')).toBe('23:59');
    for (const text of ['24:00', '12:60', '1230']) {
      expect(parseTime(text)).toBeNull();
    }
  });

  it('pages by month to the month end and shows whole weeks from the week start', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('0100-01-15', -1)).toBe('0099-12-15');
    expect(addMonths('0099-12-15', 1)).toBe('0100-01-15');
    expect(clampDate(addMonths('9999-12-01', 1))).toBe('9999-12-31');
    // November 2026 begins on a Sunday.
    const sunday = monthWeeks('2026-11-17', 7);
    expect(sunday[0]![0]).toBe('2026-11-01');
    const monday = monthWeeks('2026-11-17', 1);
    expect(monday[0]![0]).toBe('2026-10-26');
    expect(monday.at(-1)!.at(-1)).toBe('2026-12-06');
    expect(monday.every((week) => week.length === 7)).toBe(true);
    // The domain's first and last months are whole weeks too; their padding is outside it.
    for (const [month, last] of [
      ['0001-01-10', '0001-01-31'],
      ['9999-12-10', '9999-12-31'],
    ] as const) {
      const days = monthWeeks(month, 1).flat();
      expect(days.length / 7).toBeLessThanOrEqual(6);
      expect(days).toContain(`${month.slice(0, 7)}-01`);
      expect(days).toContain(last);
      expect(days.filter(inDomain).every((day) => day.length === 10)).toBe(true);
    }
    expect(inDomain(monthWeeks('9999-12-10', 1).flat().at(-1)!)).toBe(false);
  });

  it('offers only whole, positive relative amounts', () => {
    expect(
      validDurations([
        { amount: 7, unit: 'day' },
        { amount: -7, unit: 'day' },
        { amount: Infinity, unit: 'hour' },
        { amount: 1.5, unit: 'hour' },
      ]),
    ).toEqual([{ amount: 7, unit: 'day' }]);
  });
});
