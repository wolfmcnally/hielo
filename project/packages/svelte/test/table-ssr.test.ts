import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import TableProbe from './TableProbe.svelte';

const body = (variant: 'read' | 'paged' | 'edit' | 'hidden' | 'loading' | 'grouped' | 'filtered') =>
  render(TableProbe, { props: { variant } }).body;

describe('ResourceTable on the server', () => {
  it('renders deterministically, with both live regions present and empty', () => {
    const first = body('read');
    expect(body('read')).toBe(first);
    const regions = [...first.matchAll(/aria-live="(polite|assertive)"[^>]*>([^<]*)</g)];
    // The table's own regions, and the preferences dialog's, which the inert page cannot use.
    expect(regions.map((match) => [match[1], match[2]])).toEqual([
      ['polite', ''],
      ['assertive', ''],
      ['polite', ''],
      ['assertive', ''],
    ]);
  });

  it('renders the property filter closed, with an initial OR filter as joined tokens', () => {
    const html = body('filtered').replace(/<!--[^>]*-->/g, '');
    expect(html, 'the editor is not a closed combobox').toMatch(
      /<input[^>]*role="combobox"[^>]*aria-expanded="false"/,
    );
    expect(html).toMatch(/aria-label="Filter Objects"/);
    expect(html, 'the OR filter is not two editable tokens').toMatch(
      /Edit filter<\/span> Size less than 2[\s\S]*Edit filter<\/span> Name is gamma\.csv/,
    );
    const joins = [...html.matchAll(/<select[^>]*aria-label="Join before ([^"]*)"[^>]*>/g)];
    expect(joins.map((match) => match[1])).toEqual(['Name is gamma.csv']);
    expect(html, 'the join does not show or').toMatch(/<option value="or" selected/);
  });

  it('offers Create filter group only when opted in, keeping the default toolbar unchanged', () => {
    const filtered = (groupCreation?: boolean) =>
      render(TableProbe, { props: { variant: 'filtered', groupCreation } }).body;
    expect(filtered()).not.toContain('Create filter group');
    expect(filtered(true)).toContain('Create filter group');
  });

  it('is a native table when read-only and a grid with page-local counts when editable', () => {
    const read = body('read');
    expect(read).toMatch(/<table[^>]*class="hielo-table__table/);
    expect(read).not.toMatch(/role="(grid|gridcell|row|columnheader|rowheader)"/);
    // A native page is not the whole set, so it states no positions counted within the page.
    const paged = body('paged');
    expect(paged, 'page 2 did not render its row').toMatch(/<tr[^>]*data-row-key="b"/);
    expect(paged, 'a native page stated positions').not.toMatch(
      /<(table|tr)\b[^>]*aria-row(count|index)=/,
    );
    expect(paged, 'paged ResourceTable omits native column metadata').not.toMatch(
      /<(table|th|td)\b[^>]*aria-col(count|index)=/,
    );
    const edit = body('edit');
    expect(edit).toMatch(/<table[^>]*role="grid"/);
    expect(edit).toMatch(/aria-rowcount="4"/);
    expect(edit).toMatch(/aria-colcount="4"/);
    expect(edit).toMatch(/<table[^>]*aria-multiselectable="true"/);
    // A loading grid counts its header row and its one loading row.
    expect(body('loading')).toMatch(/<table[^>]*aria-rowcount="2"/);
    expect(edit).toMatch(/<th[^>]*scope="row"[^>]*role="rowheader"/);
  });

  it('a grouped head adds a counted group row whose header spans its own column group', () => {
    const html = body('grouped').replace(/<!--[^>]*-->/g, '');
    // Header rows 1 (groups) and 2 (columns), then three body rows.
    expect(html).toMatch(/<table[^>]*aria-rowcount="5"/);
    expect(
      [...html.matchAll(/<tr[^>]*data-row-key="[^"]*"[^>]*aria-rowindex="(\d+)"/g)].map(
        (m) => m[1],
      ),
    ).toEqual(['3', '4', '5']);
    expect(html).toMatch(/<th[^>]*scope="colgroup"[^>]*colspan="2"[^>]*>\s*File/);
    // Selection, the group's two columns, and actions: one physical column group each.
    expect(html.match(/<colgroup/g)).toHaveLength(3);
    expect(html).toMatch(/hielo-table__table--sticky-head/);
  });

  it('puts aria-sort on the primary header only and summarizes every sort key', () => {
    const html = body('read');
    expect([...html.matchAll(/aria-sort="(\w+)"/g)].map((m) => m[1])).toEqual(['descending']);
    expect(html).toMatch(/Sort 2, ascending/);
    expect(html).toMatch(/Sorted by Size, descending, then Name, ascending/);
  });

  it('labels the page checkbox and resolves a disabled row reason reference', () => {
    const html = body('read');
    expect(html).toMatch(/aria-label="Select all on this page"/);
    const reference = /aria-label="Select beta\.csv"[^>]*aria-describedby="([^"]+)"/.exec(html);
    expect(reference).not.toBeNull();
    expect(html).toContain(`id="${reference![1]}">Locked by retention<`);
    expect(html).toMatch(/aria-label="Actions for alpha\.csv"/);
  });

  it('offers actions as unavailable when nothing handles them', () => {
    const html = body('read');
    expect(html).toMatch(/role="menuitem"[^>]*aria-disabled="true"/);
    expect(html).toContain('Not available');
  });

  it('keeps the row header when preferences hide every column', () => {
    const html = body('hidden');
    expect(html).toMatch(/<th[^>]*scope="row"[^>]*>(?:<!--[^>]*-->|\s)*alpha\.csv/);
    expect(html).not.toMatch(/>Size</);
  });
});
