import { describe, expect, it } from 'vitest';

import {
  addMonths,
  clampDate,
  format12HourTime,
  formatDateInputDisplay,
  getDayPeriods,
  getLocalizedDateFormatter,
  inDomain,
  monthWeeks,
  parseDate,
  parseDateInput,
  parseMonth,
  parseTime,
  parseTimeInput,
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

describe('localized date and time input parsing', () => {
  it('parses ISO, slashed, full-width ASCII, and long-localized dates and months', () => {
    const enDay = getLocalizedDateFormatter('en-US', false);
    const deDay = getLocalizedDateFormatter('de-DE', false);
    const jaMonth = getLocalizedDateFormatter('ja-JP', true);

    expect(parseDateInput('２０２６－０３－０５', { monthOnly: false, editFormat: 'iso' })).toBe(
      '2026-03-05',
    );
    for (const invalid of [
      '２０２６－０２－３０',
      '２０２６／３／５',
      '３－５－２０２６',
      '２０２６－③－５',
    ]) {
      expect(parseDateInput(invalid, { monthOnly: false, editFormat: 'iso' }), invalid).toBeNull();
    }
    expect(parseDateInput('2026/03/05', { monthOnly: false, editFormat: 'slashed' })).toBe(
      '2026-03-05',
    );
    expect(
      parseDateInput('２０２６／０３／０５', { monthOnly: false, editFormat: 'slashed' }),
    ).toBe('2026-03-05');
    expect(parseDateInput('2026/03-05', { monthOnly: false, editFormat: 'slashed' })).toBeNull();
    expect(parseDateInput('2026/03/05', { monthOnly: false, editFormat: 'iso' })).toBeNull();
    expect(
      parseDateInput(enDay.format('2026-03-05'), {
        monthOnly: false,
        editFormat: 'iso',
        localized: enDay,
      }),
    ).toBe('2026-03-05');
    expect(
      parseDateInput(deDay.format('2026-03-05'), {
        monthOnly: false,
        editFormat: 'iso',
        localized: deDay,
      }),
    ).toBe('2026-03-05');
    expect(
      parseDateInput(jaMonth.format('2026-03'), {
        monthOnly: true,
        editFormat: 'iso',
        localized: jaMonth,
      }),
    ).toBe('2026-03');
    expect(
      formatDateInputDisplay('2026-03-05', false, {
        monthOnly: false,
        editFormat: 'slashed',
        localized: enDay,
      }),
    ).toBe(enDay.format('2026-03-05'));
    expect(
      formatDateInputDisplay('2026-03-05', true, {
        monthOnly: false,
        editFormat: 'slashed',
        localized: enDay,
      }),
    ).toBe('2026/03/05');
    expect(
      formatDateInputDisplay('not-a-date', false, {
        monthOnly: false,
        editFormat: 'slashed',
        localized: enDay,
      }),
    ).toBe('not-a-date');
  });

  it('parses 24-hour, full-width, English AM/PM, and localized day-period times strictly', () => {
    const enPeriods = getDayPeriods('en-US');
    const jaPeriods = getDayPeriods('ja-JP');
    const esPeriods = getDayPeriods('es-ES');

    expect(parseTimeInput('０９：０５', { acceptDayPeriods: false, dayPeriods: enPeriods })).toBe(
      '09:05',
    );
    expect(
      parseTimeInput('1:05 PM', { acceptDayPeriods: false, dayPeriods: enPeriods }),
    ).toBeNull();
    expect(parseTimeInput('1:05 PM', { acceptDayPeriods: true, dayPeriods: enPeriods })).toBe(
      '13:05',
    );
    expect(parseTimeInput('  1:05\tpM  ', { acceptDayPeriods: true, dayPeriods: enPeriods })).toBe(
      '13:05',
    );
    expect(parseTimeInput('7:04am', { acceptDayPeriods: true, dayPeriods: enPeriods })).toBe(
      '07:04',
    );
    expect(parseTimeInput('12:00 am', { acceptDayPeriods: true, dayPeriods: enPeriods })).toBe(
      '00:00',
    );
    expect(parseTimeInput('12:00pm', { acceptDayPeriods: true, dayPeriods: enPeriods })).toBe(
      '12:00',
    );
    expect(parseTimeInput('１：０５ PM', { acceptDayPeriods: true, dayPeriods: enPeriods })).toBe(
      '13:05',
    );

    expect(format12HourTime('13:05', enPeriods)).toBe('1:05 PM');
    expect(format12HourTime('00:30', enPeriods)).toBe('12:30 AM');

    if (jaPeriods.length === 2) {
      const jaAfternoon = format12HourTime('13:05', jaPeriods);
      expect(parseTimeInput(jaAfternoon, { acceptDayPeriods: true, dayPeriods: jaPeriods })).toBe(
        '13:05',
      );
      expect(
        parseTimeInput('午後１：０５', { acceptDayPeriods: true, dayPeriods: jaPeriods }),
      ).toBe('13:05');
      expect(
        parseTimeInput('１：０５午後', { acceptDayPeriods: true, dayPeriods: jaPeriods }),
      ).toBeNull();
      for (const invalid of ['午後１３：０５', '午後１：５', '午 後１：０５']) {
        expect(
          parseTimeInput(invalid, { acceptDayPeriods: true, dayPeriods: jaPeriods }),
          invalid,
        ).toBeNull();
      }
      expect(
        parseTimeInput('午後１：０５', { acceptDayPeriods: true, dayPeriods: enPeriods }),
      ).toBeNull();
    }
    if (esPeriods.length === 2) {
      const esAfternoon = format12HourTime('13:05', esPeriods);
      expect(parseTimeInput(esAfternoon, { acceptDayPeriods: true, dayPeriods: esPeriods })).toBe(
        '13:05',
      );
    }

    for (const invalid of [
      '２４：００',
      '９：５',
      '９：⓪５',
      '0:15 AM',
      '13:15 PM',
      '12:60 PM',
      '1:05  PM',
      '1:05\u00a0PM',
      '1:05 ＰＭ',
      '1:05 PM!',
    ]) {
      expect(
        parseTimeInput(invalid, { acceptDayPeriods: true, dayPeriods: enPeriods }),
        invalid,
      ).toBeNull();
    }
  });
});
