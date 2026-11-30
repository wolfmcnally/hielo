import { describe, expect, it } from 'vitest';

import vectors from '../../../fixtures/selection.json';
import {
  DEFAULT_SELECTION_POLICY,
  deselect,
  EMPTY_SELECTION,
  retainOnQueryChange,
  select,
  selectAll,
  selectRange,
} from '../src/index';
import type { ResourceRecord, SelectionPolicy } from '../src/index';
import { treeRecords } from './fixture-records';
import { project } from './view';

const multiple: SelectionPolicy = { ...DEFAULT_SELECTION_POLICY, mode: 'multiple' };
const context = (policy: Partial<SelectionPolicy> = {}, disabled: string[] = []) => ({
  policy: { ...multiple, ...policy },
  records: treeRecords,
  isDisabled: (id: string) => disabled.includes(id),
});
const sorted = (set: ReadonlySet<string>) => [...set].sort();

describe('selection policy', () => {
  it('ships the defaults the shared vectors state', () => {
    expect(DEFAULT_SELECTION_POLICY).toEqual(vectors.defaults);
  });

  it('selects a range in logical display order, skipping disabled rows, without cascading', () => {
    const order = project(
      { sort: [{ columnId: 'name', direction: 'asc' }] },
      new Set(['prefix:logs/']),
    ).rows.map((row) => row.record.id);
    const policy = context({ hierarchyPolicy: 'cascade' }, ['object:logs/2026-11-02.log']);
    const anchored = { selected: new Set<string>(), anchor: 'object:config.json' };
    const result = selectRange(anchored, 'prefix:logs/old/', order, policy);
    expect(sorted(result.selected)).toEqual([
      'object:config.json',
      'object:logs/2026-11-01.log',
      'prefix:empty/',
      'prefix:logs/',
      'prefix:logs/old/',
    ]);
    expect(result.selected.has('object:logs/old/2025-12-31.log')).toBe(false);
  });

  it('starts a range at the target when there is no anchor', () => {
    const result = selectRange(EMPTY_SELECTION, 'prefix:empty/', ['prefix:empty/'], context());
    expect([sorted(result.selected), result.anchor]).toEqual([['prefix:empty/'], 'prefix:empty/']);
  });

  it('starts a range at the target when the anchor is off the order', () => {
    const anchored = { selected: new Set(['prefix:archive/']), anchor: 'prefix:archive/' };
    const result = selectRange(anchored, 'prefix:empty/', ['prefix:empty/'], context());
    expect([sorted(result.selected), result.anchor]).toEqual([
      ['prefix:archive/', 'prefix:empty/'],
      'prefix:empty/',
    ]);
  });

  it('refuses a range whose target is off the order', () => {
    const anchored = { selected: new Set(['prefix:empty/']), anchor: 'prefix:empty/' };
    expect(selectRange(anchored, 'prefix:archive/', ['prefix:empty/'], context())).toBe(anchored);
  });

  it('changes nothing while selection is off', () => {
    const state = select(EMPTY_SELECTION, 'object:config.json', context());
    const off = context({ mode: 'none' });
    expect(select(state, 'prefix:empty/', off)).toBe(state);
    expect(deselect(state, 'object:config.json', off)).toBe(state);
    expect(retainOnQueryChange(state, { text: 'a' }, { text: 'b' }, off)).toBe(state);
  });

  it('cascades through a very wide sibling group without exhausting the stack', () => {
    const width = 150_000;
    const records: ResourceRecord<null>[] = [
      { id: 'root', value: null },
      { id: 'middle', value: null, parentId: 'root' },
      ...Array.from({ length: width }, (_, index) => ({
        id: `leaf${index}`,
        value: null,
        parentId: 'middle',
      })),
    ];
    const cascade = {
      policy: { ...multiple, hierarchyPolicy: 'cascade' as const },
      records,
      isDisabled: () => false,
    };
    expect(select(EMPTY_SELECTION, 'root', cascade).selected.size).toBe(width + 2);
  });

  it('keeps single mode to one id and refuses bulk selection in it', () => {
    const single = context({ mode: 'single' });
    const one = select(EMPTY_SELECTION, 'prefix:archive/', single);
    expect(selectAll(one, { page: ['prefix:empty/'], loaded: [] }, single)).toBe(one);
    expect(selectRange(one, 'prefix:empty/', ['prefix:archive/', 'prefix:empty/'], single)).toBe(
      one,
    );
  });

  it('takes loaded scope from every matching id, including other pages and collapsed branches', () => {
    const view = project({ page: { kind: 'offset', index: 1, size: 1 } }, new Set());
    const page = view.rows.map((row) => row.record.id);
    const result = selectAll(
      EMPTY_SELECTION,
      { page, loaded: view.matchingIds },
      context({ selectAllScope: 'loaded' }),
    );
    expect(page.length).toBe(1);
    expect(sorted(result.selected)).toEqual(
      sorted(new Set(treeRecords.map((record) => record.id))),
    );
  });

  it('refuses all-matching select-all without a source that resolves it', () => {
    // Refused like every other selection the policy does not allow: the state comes back
    // unchanged, so a control wired to it never throws out of its handler.
    const ids = treeRecords.map((record) => record.id);
    const state = { selected: new Set([ids[0]!]), anchor: ids[0]! };
    expect(
      selectAll(state, { page: ids, loaded: ids }, context({ selectAllScope: 'allMatching' })),
    ).toBe(state);
  });

  it('selects the shown rows for visible select-all, as page select-all does', () => {
    // The first page's roots with every folder expanded: their descendants are shown, the other
    // pages' roots are not.
    const folders = new Set(treeRecords.filter((r) => r.hasChildren).map((r) => r.id));
    const view = project({ page: { kind: 'offset', index: 1, size: 1 } }, folders);
    const scope = { page: view.rows.map((row) => row.record.id), loaded: view.matchingIds };
    const disabled = scope.page.at(-1)!;
    const visible = selectAll(
      EMPTY_SELECTION,
      scope,
      context({ selectAllScope: 'visible' }, [disabled]),
    );
    const page = selectAll(EMPTY_SELECTION, scope, context({ selectAllScope: 'page' }, [disabled]));
    expect(sorted(visible.selected), 'visible select-all did not select the shown rows').toEqual(
      sorted(new Set(scope.page.filter((id) => id !== disabled))),
    );
    expect(sorted(visible.selected)).toEqual(sorted(page.selected));
    expect(scope.loaded.length, 'the fixture shows every loaded row').toBeGreaterThan(
      scope.page.length,
    );
  });

  it('keeps the selection for an equal filter rebuilt in another member order, and clears it for a changed one', () => {
    const state = select(EMPTY_SELECTION, 'object:config.json', context());
    const before = {
      filter: {
        kind: 'compare' as const,
        property: 'kind',
        operator: '=' as const,
        value: 'object',
      },
    };
    const rebuilt = JSON.parse(
      '{"filter":{"value":"object","operator":"=","property":"kind","kind":"compare"}}',
    );
    expect(retainOnQueryChange(state, before, rebuilt, context())).toBe(state);
    expect(
      retainOnQueryChange(
        state,
        before,
        { filter: { ...before.filter, value: 'prefix' } },
        context(),
      ).selected.size,
    ).toBe(0);
  });
});
