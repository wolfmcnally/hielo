import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import PrimitivesTableProbe from './PrimitivesTableProbe.svelte';

const html = (grid: boolean) => render(PrimitivesTableProbe, { props: { grid } }).body;
// Opening tags only, without Svelte's scoping classes, which are not part of the contract.
const tags = (markup: string, name: string) =>
  [...markup.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((match) =>
    match[0].replace(/ class="([^"]*)"/, (_, classes: string) => {
      const kept = classes
        .split(' ')
        .filter((token) => token !== '' && !token.startsWith('svelte-'));
      return kept.length === 0 ? '' : ` class="${kept.join(' ')}"`;
    }),
  );

describe('table primitives on the server', () => {
  it('render deterministically', () => {
    expect(html(false)).toBe(html(false));
    expect(html(true)).toBe(html(true));
  });

  it('make header cells column headers in the head and row headers in the body', () => {
    const th = tags(html(false), 'th');
    expect(th.slice(0, 3).every((tag) => tag.includes('scope="col"'))).toBe(true);
    expect(th.slice(3).every((tag) => tag.includes('scope="row"'))).toBe(true);
  });

  it('render a native table with no grid roles, indices or selection state', () => {
    const markup = html(false);
    expect(markup).not.toMatch(/role="(grid|row|gridcell|columnheader|rowheader)"/);
    expect(markup, 'ordinary native table omits authored column metadata').not.toMatch(
      /aria-(colcount|colindex)=/,
    );
    expect(markup).not.toMatch(/aria-(rowindex|rowcount|selected|multiselectable)=/);
  });

  it('states the unknown native column total and the starting position of each span', () => {
    const markup = render(PrimitivesTableProbe, { props: { columnWindow: true } }).body;
    const [table] = tags(markup, 'table');
    const rows = [...markup.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gs)].map((row) =>
      [...row[1]!.matchAll(/<(th|td)\b[^>]*>/g)].map(([cell, element]) => ({
        element,
        index: /aria-colindex="(\d+)"/.exec(cell)?.[1],
        span: /colspan="(\d+)"/.exec(cell)?.[1],
      })),
    );
    expect(
      { count: /aria-colcount="(-?\d+)"/.exec(table!)?.[1], rows },
      'native column window count and starting positions',
    ).toEqual({
      count: '-1',
      rows: [
        [
          { element: 'th', index: '1', span: undefined },
          { element: 'th', index: '3', span: undefined },
          { element: 'th', index: '6', span: '2' },
        ],
        [
          { element: 'td', index: '1', span: undefined },
          { element: 'th', index: '3', span: undefined },
          { element: 'td', index: '6', span: '2' },
        ],
      ],
    });
  });

  it('give a grid root, its rows and its cells their grid roles and indices', () => {
    const markup = html(true);
    expect(tags(markup, 'table')[0]).toMatch(
      /role="grid" aria-rowcount="3" aria-multiselectable="true" aria-colcount="3"/,
    );
    expect(
      tags(markup, 'tr').map((tag) => /role="row" aria-rowindex="(\d)"/.exec(tag)?.[1]),
    ).toEqual(['1', '2', '3']);
    expect(tags(markup, 'tr').map((tag) => /aria-selected="(\w+)"/.exec(tag)?.[1])).toEqual([
      undefined,
      'true',
      'false',
    ]);
    const th = tags(markup, 'th');
    expect(th.slice(0, 3).every((tag) => tag.includes('role="columnheader"'))).toBe(true);
    expect(th.slice(3).every((tag) => tag.includes('role="rowheader"'))).toBe(true);
    expect(tags(markup, 'td').every((tag) => tag.includes('role="gridcell"'))).toBe(true);
  });

  it('put aria-sort on column headers only', () => {
    expect([...html(true).matchAll(/aria-sort="(\w+)"/g)].map((match) => match[1])).toEqual([
      'descending',
    ]);
  });

  it('identify rows and cells for the grid and class data cells, not structural ones', () => {
    const markup = html(false);
    expect(tags(markup, 'tr')).toEqual([
      '<tr data-row-kind="header">',
      '<tr data-row-key="a" class="hielo-table__row--selected">',
      '<tr data-row-key="b" data-stale="">',
    ]);
    expect(tags(markup, 'th')).toEqual([
      '<th scope="col" data-column-kind="select">',
      '<th scope="col" data-column-key="name" class="hielo-table__header">',
      '<th scope="col" data-column-key="size" class="hielo-table__header hielo-table__header--end" aria-sort="descending">',
      '<th scope="row" data-column-key="name" class="hielo-table__cell">',
      '<th scope="row" data-column-key="name" class="hielo-table__cell">',
    ]);
    expect(tags(markup, 'td')).toContain('<td data-column-kind="select" class="probe-select">');
    expect(tags(markup, 'td')).toContain(
      '<td data-column-key="size" class="hielo-table__cell hielo-table__cell--end">',
    );
  });

  it('shade body rows only, in either mode', () => {
    for (const grid of [false, true]) {
      const markup = render(PrimitivesTableProbe, { props: { grid, shaded: true } }).body;
      const rows = tags(markup, 'tr');
      expect(rows[0], 'a head row was shaded').not.toContain('data-shaded');
      expect(rows[2], 'a shaded body row was not marked').toContain('data-shaded=""');
    }
  });

  it('allow cell content to supply its own inline padding', () => {
    expect(html(true)).not.toContain('padding-inline');
    const markup = render(PrimitivesTableProbe, { props: { grid: true, padding: 'none' } }).body;
    expect(tags(markup, 'th').find((tag) => tag.includes('data-column-key="size"'))).toContain(
      'padding-inline: 0',
    );
    expect(tags(markup, 'td').find((tag) => tag.includes('data-column-key="size"'))).toContain(
      'padding-inline: 0',
    );
  });

  it('apply accessible naming and description to column and row headers', () => {
    for (const grid of [false, true]) {
      const markup = render(PrimitivesTableProbe, { props: { grid, headerLabels: true } }).body;
      const th = tags(markup, 'th');
      const column = th.find(
        (tag) => tag.includes('scope="col"') && tag.includes('data-column-key="size"'),
      );
      const row = th.find(
        (tag) => tag.includes('scope="row"') && tag.includes('aria-label="First report"'),
      );
      expect(column).toContain('aria-labelledby="files-size-label"');
      expect(column).toContain('aria-describedby="files-note"');
      expect(column).toContain('aria-sort="descending"');
      expect(row).toBeDefined();
      expect(row).not.toContain('aria-sort');
    }
  });

  it('name the region by the caption and describe the table', () => {
    const markup = html(false);
    const caption = /<caption id="([^"]+)"[^>]*>Files</.exec(markup);
    expect(caption).not.toBeNull();
    expect(markup).toContain(`aria-labelledby="${caption![1]}"`);
    const described = /<table[^>]*aria-describedby="([^"]+)"/.exec(markup)![1]!.split(' ');
    // The root's own description first, then the host's ids, each naming its element.
    expect(described.slice(1)).toEqual(['files-help', 'files-note']);
    const text = (id: string) => new RegExp(`id="${id}"[^>]*>([^<]*)<`).exec(markup)?.[1];
    expect(described.map(text)).toEqual([
      'Sorted by Size',
      'Files you can download',
      'Sizes are in bytes',
    ]);
  });
});

it.each([false, true])(
  'forwards atomic positioning, row labels and window positions with grid %s',
  (grid) => {
    const markup = render(PrimitivesTableProbe, { props: { grid, rowLayout: true } }).body;
    const body = tags(markup, 'tbody')[0];
    expect(body).toContain('class="positioned-body"');
    expect(body).toContain('style="position: relative; height: 120px"');
    const [, row, lastRow] = tags(markup, 'tr');
    expect(row).toContain('data-row-key="a"');
    expect(row).toContain('aria-labelledby="files-row-label"');
    expect(row).toContain('aria-describedby="files-note"');
    expect(row).toContain('style="height: 48px; transform: translateY(6px)"');
    expect(row).toContain('positioned-row');
    expect(row).toContain('hielo-table__row--selected');
    expect(lastRow).toContain('aria-label="Archived report"');
    if (grid) {
      expect(row).toContain('aria-selected="true"');
    }
    // A window of a larger set states its total and each row's place in it, in either mode.
    const table = tags(markup, 'table')[0]!;
    expect(/aria-rowcount="(\d+)"/.exec(table)?.[1], 'the window total').toBe('20');
    expect(
      tags(markup, 'tr').map((tag) => /aria-rowindex="(\d+)"/.exec(tag)?.[1]),
      "the rows' positions in the whole set",
    ).toEqual(['1', '12', '13']);
    if (!grid) {
      // The probe supplies grid-only inputs too; a native table takes only the positions.
      expect(markup).not.toMatch(/role="(grid|row|gridcell|columnheader|rowheader)"/);
      expect(markup).not.toMatch(/aria-(colcount|selected|multiselectable)=/);
    }
  },
);
