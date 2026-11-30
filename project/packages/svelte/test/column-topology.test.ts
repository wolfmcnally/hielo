import { describe, expect, it } from 'vitest';

import {
  arrangeColumns,
  groupedOrder,
  projectColumnTopology,
  type ColumnGroup,
  type TableColumn,
} from '../src/lib/table/columns';

const definitions = [
  { id: 'usage', header: 'Usage' },
  { id: 'eu', header: 'EU', parent: 'usage' },
  { id: 'quota', header: 'Quota' },
] satisfies readonly ColumnGroup[];

const columns = [
  { id: 'summary' },
  { id: 'usage', group: 'eu' },
  { id: 'limit', group: 'quota' },
  { id: 'actual', group: 'usage' },
  { id: 'forecast', group: 'eu' },
  { id: 'note' },
];
const groupOf = (id: string) => columns.find((column) => column.id === id)?.group;
const headerLayout = (topology: ReturnType<typeof projectColumnTopology>) =>
  topology.groupRows.map((row) =>
    row.map((cell) => [cell.kind === 'group' ? cell.group.id : null, cell.start, cell.span]),
  );

describe('nested column topology', () => {
  it('keeps sibling branches contiguous without losing mixed-depth and ungrouped leaves', () => {
    const topology = projectColumnTopology(columns, definitions, groupOf);

    expect(topology.ordered.map(({ id }) => id)).toEqual([
      'summary',
      'usage',
      'forecast',
      'actual',
      'limit',
      'note',
    ]);
    expect(
      topology.leaves.map(({ entry, ancestors }) => [entry.id, ...ancestors.map(({ id }) => id)]),
    ).toEqual([
      ['summary'],
      ['usage', 'usage', 'eu'],
      ['forecast', 'usage', 'eu'],
      ['actual', 'usage'],
      ['limit', 'quota'],
      ['note'],
    ]);
    expect(headerLayout(topology)).toEqual([
      [
        [null, 0, 1],
        ['usage', 1, 3],
        ['quota', 4, 1],
        [null, 5, 1],
      ],
      [
        [null, 0, 1],
        ['eu', 1, 2],
        [null, 3, 3],
      ],
    ]);
  });

  it('omits hidden branches from visible rows while their representatives retain ordering', () => {
    const hidden = new Set(['usage', 'forecast', 'limit']);
    const topology = projectColumnTopology(
      columns,
      definitions,
      groupOf,
      ({ id }) => !hidden.has(id),
    );

    expect(topology.ordered.map(({ id }) => id)).toEqual([
      'summary',
      'usage',
      'forecast',
      'actual',
      'limit',
      'note',
    ]);
    expect(topology.leaves.map(({ entry }) => entry.id)).toEqual(['summary', 'actual', 'note']);
    expect(headerLayout(topology)).toEqual([
      [
        [null, 0, 1],
        ['usage', 1, 1],
        [null, 2, 1],
      ],
    ]);

    const hiddenFirst = projectColumnTopology(
      columns,
      definitions,
      groupOf,
      ({ id }) => id !== 'usage',
    );
    expect(hiddenFirst.leaves.map(({ entry }) => entry.id)).toEqual([
      'summary',
      'forecast',
      'actual',
      'limit',
      'note',
    ]);
  });

  it('uses preferred sibling order while preserving existing leaf visibility and width rules', () => {
    function value(row: Record<string, string>, id: string) {
      return row[id];
    }
    const definitionsForTable: TableColumn<Record<string, string>>[] = columns.map((column) => ({
      ...column,
      header: column.id,
      value: (row) => value(row, column.id),
    }));
    const preferred = ['summary', 'limit', 'forecast', 'actual', 'usage', 'note'];
    const arranged = arrangeColumns(
      definitionsForTable,
      {
        version: 1,
        pageSize: 10,
        density: 'comfortable',
        sort: [],
        columns: preferred.map((id) => ({
          id,
          visible: id !== 'summary' && id !== 'forecast',
          ...(id === 'usage' ? { width: 180 } : {}),
        })),
      },
      definitions,
    );
    expect(arranged.map(({ column }) => column.id)).toEqual([
      'summary',
      'limit',
      'usage',
      'actual',
      'note',
    ]);
    expect(arranged.find(({ column }) => column.id === 'usage')?.width).toBe(180);
  });

  it('preserves canonical one-level ordering and renders no empty group rows', () => {
    const flat = definitions.map(({ id, header }) => ({ id, header }));
    expect(projectColumnTopology(columns, flat, groupOf).ordered).toEqual(
      groupedOrder(columns, groupOf),
    );
    expect(projectColumnTopology([], definitions, groupOf)).toEqual({
      ordered: [],
      leaves: [],
      groupRows: [],
    });
    expect(projectColumnTopology(columns, [], groupOf).groupRows).toEqual([]);
  });

  it('ends unknown parent chains, demotes cyclic branches and honors the first duplicate definition', () => {
    const invalid: ColumnGroup[] = [
      { id: 'missing-parent', header: 'Known', parent: 'unknown' },
      { id: 'missing-parent', header: 'Duplicate', parent: 'cycle-a' },
      { id: 'cycle-a', header: 'A', parent: 'cycle-b' },
      { id: 'cycle-b', header: 'B', parent: 'cycle-a' },
      { id: 'through-cycle', header: 'Through cycle', parent: 'cycle-b' },
      { id: 'self-cycle', header: 'Self', parent: 'self-cycle' },
    ];
    const entries = ['missing-parent', 'unknown', 'cycle-a', 'through-cycle', 'self-cycle'].map(
      (id) => ({ id }),
    );
    const topology = projectColumnTopology(entries, invalid, (id) => id);

    expect(topology.ordered).toEqual(entries);
    expect(topology.leaves.map(({ ancestors }) => ancestors.map(({ header }) => header))).toEqual([
      ['Known'],
      [],
      [],
      [],
      [],
    ]);
    expect(headerLayout(topology)).toEqual([
      [
        ['missing-parent', 0, 1],
        [null, 1, 4],
      ],
    ]);
  });
});
