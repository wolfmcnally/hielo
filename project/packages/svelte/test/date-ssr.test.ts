import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Probe from './DateProbe.svelte';

// The date controls on the server: the pickers inside the field contract with their range in
// its zone, and the calendar grid in its provider's locale and the Gregorian calendar.

type Props = NonNullable<Parameters<typeof render<typeof Probe>>[1]>['props'];
const html = (props: Props) =>
  render(Probe, { props })
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/ svelte-\w+/g, '');
const all = (markup: string, pattern: RegExp) => [...markup.matchAll(pattern)].map((m) => m[1]);

describe('the date controls on the server', () => {
  it('label the pickers through their fields and show the range in its zone', () => {
    const markup = html({ probe: 'pickers' });
    const input = /<input[^>]*class="hielo-input"[^>]*>/.exec(markup)![0];
    const id = / id="([^"]*)"/.exec(input)![1];
    expect(markup).toContain(`for="${id}"`);
    expect(input).toContain('aria-invalid="true"');
    expect(input).toContain('value="2026-11-25"');
    const group = /<div[^>]*class="hielo-date-range"[^>]*>/.exec(markup)![0];
    const labelledBy = / aria-labelledby="([^"]*)"/.exec(group)![1];
    expect(markup).toContain(`id="${labelledBy}">Report period<`);
    expect(markup).toContain('Nov 1, 2026, 00:00 – Nov 7, 2026, 23:59 (Europe/Paris)');
    // A closed calendar is not rendered, so the server needs no clock.
    expect(markup).not.toContain('role="grid"');
  });

  it('uses native readonly fields with form names and values', () => {
    const markup = html({ probe: 'inputs' });
    for (const [name, value] of [
      ['date', '2026-11-25'],
      ['time', '09:05'],
    ]) {
      const input = new RegExp(`<input[^>]* name="${name}"[^>]*>`).exec(markup)?.[0];
      expect(input).toContain(' readonly');
      expect(input).not.toContain(' disabled');
      expect(input).toContain(`value="${value}"`);
    }
  });

  it('renders restricted date inputs and disabled calendar buttons without a popover', () => {
    const markup = html({ probe: 'restricted' });
    expect(markup).toMatch(/<input[^>]*name="disabledDate"[^>]* disabled/);
    expect(markup).toMatch(/<input[^>]*name="readonlyDate"[^>]* readonly/);
    expect(markup.match(/<button[^>]* disabled[^>]*>/g)).toHaveLength(2);
    expect(markup).not.toContain('popovertarget');
  });

  it('keeps a restricted range summary and only the readonly button is focusable', () => {
    const markup = html({ probe: 'restricted-range' });
    const [disabled, readonly] = markup.match(/<button[^>]*>/g)!;
    expect(disabled).toMatch(/\sdisabled(?:=|\s|>)/);
    expect(readonly).not.toMatch(/\sdisabled(?:=|\s|>)/);
    expect(readonly).toContain('aria-disabled="true"');
    const description = /aria-describedby="([^"]*)"/.exec(readonly!)![1];
    expect(markup).toContain(
      `id="${description}" class="hielo-date-range__summary">Last day (Europe/Paris)`,
    );
    expect(markup).not.toContain('popovertarget');
  });

  it('aligns weekday labels and calendar cells to an explicit start of week', () => {
    const grid = (startOfWeek: number) => html({ probe: 'grid', locale: 'de-DE', startOfWeek });
    const saturday = grid(6);
    expect(all(saturday, /<th[^>]*aria-label="([^"]*)"/g)).toEqual([
      'Samstag',
      'Sonntag',
      'Montag',
      'Dienstag',
      'Mittwoch',
      'Donnerstag',
      'Freitag',
    ]);
    expect(all(saturday, /<td[^>]*aria-label="([^"]*)"/g)[0]).toBe('Samstag, 31. Oktober 2026');
    for (const invalid of [-1, 7, 1.5, NaN]) {
      expect(all(grid(invalid), /<th[^>]*aria-label="([^"]*)"/g)[0]).toBe('Montag');
    }
  });

  it('draws the grid in the locale, its weeks from the locale week start, in Gregorian years', () => {
    const german = html({ probe: 'grid', locale: 'de-DE' });
    expect(german).toContain('November 2026');
    expect(all(german, /<th[^>]*aria-label="([^"]*)"/g)).toEqual([
      'Montag',
      'Dienstag',
      'Mittwoch',
      'Donnerstag',
      'Freitag',
      'Samstag',
      'Sonntag',
    ]);
    // Monday starts the week, so the grid opens on 26 October.
    expect(all(german, /<td[^>]*aria-label="([^"]*)"/g)[0]).toBe('Montag, 26. Oktober 2026');
    expect(german).toMatch(/aria-label="Mittwoch, 25\. November 2026"[^>]*aria-current="date"/);

    // Thai defaults to the Buddhist calendar; the grid's month stays in Gregorian years.
    const thai = html({ probe: 'grid', locale: 'th-TH' });
    expect(thai).toMatch(/พฤศจิกายน 2026/);
    expect(thai).not.toContain('2569');
  });
});
