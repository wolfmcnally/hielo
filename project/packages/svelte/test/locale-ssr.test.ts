import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import LocaleProbe from './LocaleProbe.svelte';

type Variant =
  'table' | 'matches' | 'loading' | 'none' | 'tree' | 'tree-matches' | 'explicit' | 'nested';
const body = (variant: Variant, catalogue: 'pseudo' | 'english' | 'none') =>
  render(LocaleProbe, { props: { variant, catalogue } }).body.replace(/<!--[^>]*-->/g, '');

// The text a reader meets: text nodes and the attributes that name or describe.
function rendered(html: string): string[] {
  const withoutStyles = html.replace(/<style[\s\S]*?<\/style>/g, '');
  const attributes = [
    ...withoutStyles.matchAll(
      /\s(?:aria-label|aria-description|aria-valuetext|title|placeholder|alt)="([^"]*)"/g,
    ),
  ].map((match) => match[1]!);
  const texts = withoutStyles
    .replace(/<[^>]*>/g, '\n')
    .split('\n')
    .map((text) => text.trim())
    .filter((text) => text !== '');
  return [...attributes, ...texts].map((text) =>
    text
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'"),
  );
}

// Letters left once Hielo's marked text, the application's marked data and formatted numbers
// are removed: each one is a string that did not come from the catalogue.
function unmarked(html: string): string[] {
  return rendered(html).filter((text) =>
    /\p{L}/u.test(
      text
        .replace(/⟦[^⟧]*⟧/g, '')
        .replace(/«[^»]*»/g, '')
        // German dates, as the de-DE locale formats them, are formatted data.
        .replace(/\d{2}\.\d{2}\.\d{4}, \d{2}:\d{2}/g, ''),
    ),
  );
}

describe('rendering on the server with a substitute catalogue', () => {
  const variants: Variant[] = ['table', 'matches', 'loading', 'none', 'tree', 'tree-matches'];
  for (const variant of variants) {
    it(`takes every string of the ${variant} view from the catalogue`, () => {
      const html = body(variant, 'pseudo');
      expect(unmarked(html), 'a string did not come from the catalogue').toEqual([]);
      expect(html, 'nothing was marked').toMatch(/⟦/);
    });
  }

  it('formats numbers and dates for the provider locale, and leaves an invalid date blank', () => {
    const html = body('table', 'pseudo');
    expect(html, 'a fractional size was not formatted for de-DE').toContain('1.234,5');
    expect(html, 'the date was not formatted in UTC for de-DE').toContain('01.01.2026, 23:30');
    // beta.csv's date is invalid: its cell, after the size, is blank.
    const row = /<tr[^>]*>(?:(?!<\/tr>)[\s\S])*«beta\.csv»[\s\S]*?<\/tr>/.exec(html)?.[0] ?? '';
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((cell) =>
      cell[1]!.replace(/<[^>]*>/g, '').trim(),
    );
    expect(cells[cells.indexOf('1') + 1], 'the invalid date cell is not blank').toBe('');
  });

  it('renders today’s English with no provider, the same as an English provider', () => {
    for (const variant of variants) {
      expect(body(variant, 'none'), `${variant} differs without a provider`).toBe(
        body(variant, 'english'),
      );
    }
    expect(body('matches', 'none')).toContain('No matches');
    expect(body('tree-matches', 'none'), 'the tree has no No matches state').toContain(
      'No matches',
    );
  });

  it('lets a nested provider change only what it names, inheriting the rest and the locale', () => {
    const texts = rendered(body('nested', 'none'));
    expect(texts, 'the nested entry was not used').toContain('Nothing matches');
    expect(texts, 'the nested provider lost its parent catalogue').toContain('⟦Clear filters⟧');
    expect(texts, 'the nested provider lost its parent locale').toContain('1.234,5');
  });

  it('keeps an explicit label over the catalogue', () => {
    const texts = rendered(body('explicit', 'pseudo'));
    expect(texts, 'the catalogue replaced an explicit label').toEqual(
      expect.arrayContaining(['Stopped', 'Try again']),
    );
    expect(texts.join(' ')).not.toMatch(/⟦/);
  });

  it('shows placeholders while the first page loads, busy and named Loading', () => {
    const html = body('loading', 'english');
    expect(html, 'no placeholders on the first load').toMatch(/data-hielo-skeleton/);
    expect(html).toMatch(/aria-busy="true"/);
    const lines = [...html.matchAll(/class="hielo-skeleton__line[ "]/g)];
    expect(lines.length, 'the placeholder count is not five without a page').toBe(5);
    expect(rendered(html)).toContain('Loading');
  });
});
