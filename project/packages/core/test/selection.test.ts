import { describe, expect, it } from 'vitest';

import vectors from '../../../fixtures/selection.json';
import {
  DEFAULT_SELECTION_POLICY,
  EMPTY_SELECTION,
  deselect,
  retainOnQueryChange,
  select,
  selectAll,
} from '../src/index';
import type {
  CollectionQuery,
  FilterExpression,
  SelectionPolicy,
  SelectionState,
  SortRule,
} from '../src/index';
import { treeRecords } from './fixture-records';
import { project } from './view';

interface Step {
  readonly action: string;
  readonly expect: readonly string[];
  readonly id?: string;
  readonly page?: number;
  readonly sort?: readonly SortRule[];
  readonly text?: string;
  readonly filter?: FilterExpression;
  readonly rejected?: boolean;
}

describe.each(vectors.scenarios)('selection: $name', (scenario) => {
  it('matches every step', () => {
    // Production defaults plus the scenario's overrides; the fixture's stated defaults are
    // checked against DEFAULT_SELECTION_POLICY separately.
    const policy: SelectionPolicy = {
      ...DEFAULT_SELECTION_POLICY,
      ...(scenario.policy as Partial<SelectionPolicy>),
    };
    const disabled = new Set((scenario as { disabled?: string[] }).disabled ?? []);
    const context = { policy, records: treeRecords, isDisabled: (id: string) => disabled.has(id) };
    let query: CollectionQuery = {
      sort: [{ columnId: 'name', direction: 'asc' }],
      page: { kind: 'offset', index: 1, size: 3 },
    };
    const expanded = new Set<string>();
    let state: SelectionState = EMPTY_SELECTION;

    for (const step of scenario.steps as readonly Step[]) {
      const before = state;
      const previous = query;
      switch (step.action) {
        case 'setPage':
          query = { ...query, page: { kind: 'offset', index: step.page!, size: 3 } };
          break;
        case 'setSort':
          query = { ...query, sort: step.sort! };
          break;
        case 'setText':
          query = { ...query, text: step.text! };
          break;
        case 'setFilter':
          query = { ...query, filter: step.filter! };
          break;
        case 'expand':
          expanded.add(step.id!);
          break;
        case 'collapse':
          expanded.delete(step.id!);
          break;
        case 'select':
          state = select(state, step.id!, context);
          break;
        case 'deselect':
          state = deselect(state, step.id!, context);
          break;
        case 'selectAll':
          {
            const view = project(query, expanded);
            state = selectAll(
              state,
              { page: view.rows.map((row) => row.record.id), loaded: view.matchingIds },
              context,
            );
          }
          break;
        default:
          throw new Error(`unknown step ${step.action}`);
      }
      state = retainOnQueryChange(state, previous, query, context);
      if (step.rejected === true) {
        expect(state.selected).toEqual(before.selected);
      }
      expect([...state.selected].sort()).toEqual([...step.expect].sort());
    }
  });
});
