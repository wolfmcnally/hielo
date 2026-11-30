import { describe, expect, it } from 'vitest';

import { parsePreferences } from '../src/index';
import type { CollectionPreferences } from '../src/index';

describe('collection preferences', () => {
  it('round-trips through JSON, keeping hidden and reordered columns in place', () => {
    const saved: CollectionPreferences = {
      version: 1,
      pageSize: 25,
      density: 'compact',
      wrapLines: false,
      stripedRows: true,
      stickyColumns: { first: 0, last: 2 },
      columns: [
        { id: 'size', visible: true, width: 120 },
        { id: 'name', visible: false },
        { id: 'modified', visible: true },
      ],
      sort: [{ columnId: 'size', direction: 'desc' }],
    };
    expect(parsePreferences(JSON.parse(JSON.stringify(saved)))).toEqual({ ok: true, value: saved });
  });

  it('drops unknown fields', () => {
    expect(parsePreferences({ version: 1, theme: 'dark' })).toEqual({
      ok: true,
      value: { version: 1 },
    });
  });

  it('reports every field error of a supported version together', () => {
    const result = parsePreferences({
      version: 1,
      pageSize: 0,
      density: 'roomy',
      wrapLines: 'false',
      stripedRows: 'true',
      stickyColumns: { first: -1, last: 1.5 },
      columns: [
        { id: 'a', visible: true },
        { id: 'a', visible: false },
        { id: '', visible: 'yes', width: -1 },
      ],
      sort: [{ columnId: 'a', direction: 'up' }],
    });
    expect(result).toEqual({
      ok: false,
      errors: [
        'pageSize: not a positive integer',
        'density: not comfortable or compact',
        'wrapLines: not a boolean',
        'stripedRows: not a boolean',
        'stickyColumns.first: not a nonnegative safe integer',
        'stickyColumns.last: not a nonnegative safe integer',
        'columns[1].id: duplicate "a"',
        'columns[2].id: not a nonempty string',
        'columns[2].visible: not a boolean',
        'columns[2].width: not a positive integer',
        'sort[0].direction: not asc or desc',
      ],
    });
  });

  it('refuses an unsupported version and a non-object on their own', () => {
    expect(parsePreferences({ version: 2, pageSize: 0 })).toEqual({
      ok: false,
      errors: ['version: unsupported 2'],
    });
    expect(parsePreferences(null)).toEqual({ ok: false, errors: ['preferences: not an object'] });
  });

  it('reports a duplicate column id together with the other errors of that column', () => {
    expect(
      parsePreferences({
        version: 1,
        columns: [
          { id: 'x', visible: true },
          { id: 'x', visible: 'yes' },
        ],
      }),
    ).toEqual({
      ok: false,
      errors: ['columns[1].id: duplicate "x"', 'columns[1].visible: not a boolean'],
    });
  });

  it('reports holes in a sparse array and never throws on an unserializable value', () => {
    expect(parsePreferences({ version: 1, columns: new Array(2) })).toEqual({
      ok: false,
      errors: ['columns[0]: not an object', 'columns[1]: not an object'],
    });
    expect(parsePreferences({ version: BigInt(1) })).toEqual({
      ok: false,
      errors: ['version: unsupported bigint'],
    });
  });
});
