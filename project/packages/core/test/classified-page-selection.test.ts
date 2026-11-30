import { describe, expect, it } from 'vitest';

import type { ResourceRecord, SelectionContext, SelectionState } from '../src/index';
import { DEFAULT_SELECTION_POLICY } from '../src/index';
import {
  classifyPageGroups,
  summarizeClassifiedPageGroup,
  toggleClassifiedPageGroup,
} from '../src/selection/classified-page';

type Region = 'east' | 'west' | 'unavailable' | 'e1';
type Value = { readonly region: Region; readonly current: boolean };
const record = (id: string, region: Region, current = true): ResourceRecord<Value> => ({
  id,
  value: { region, current },
});
const e1 = { ...record('e1', 'east'), hasChildren: true };
const e2 = record('e2', 'east');
const e3 = record('e3', 'east');
const e4 = { ...record('e4', 'east'), parentId: 'e1' };
const e5 = record('e5', 'east');
const w1 = record('w1', 'west');
const classify = (page: readonly ResourceRecord<Value>[]) =>
  classifyPageGroups(
    page,
    (resource) => resource.value.region,
    (resource) => resource.value.current,
  );
const context = (
  mode: SelectionContext<Value>['policy']['mode'] = 'multiple',
  disabled = ['e3'],
): SelectionContext<Value> => ({
  policy: {
    ...DEFAULT_SELECTION_POLICY,
    mode,
    hierarchyPolicy: 'cascade',
    selectAllScope: 'allMatching',
  },
  records: [e1, e2, e3, e4, e5, w1],
  isDisabled: (id) => disabled.includes(id),
});

describe('classified logical-page selection', () => {
  it('orders groups by first appearance and deduplicates resource IDs across groups', () => {
    expect(
      classify([
        w1,
        e1,
        record('e1', 'west'),
        record('u1', 'unavailable', false),
        record('c1', 'e1'),
        e2,
      ]),
    ).toEqual([
      { key: 'west', memberIds: ['w1'], eligibleIds: ['w1'] },
      { key: 'east', memberIds: ['e1', 'e2'], eligibleIds: ['e1', 'e2'] },
      { key: 'unavailable', memberIds: ['u1'], eligibleIds: [] },
      { key: 'e1', memberIds: ['c1'], eligibleIds: ['c1'] },
    ]);
  });

  it('toggles mixed then checked within one page and leaves other selections and anchor intact', () => {
    const [east] = classify([e1, e2, e3, w1]);
    const policy = context();
    const before: SelectionState = { selected: new Set(['e1', 'w1', 'e4']), anchor: 'w1' };
    expect(summarizeClassifiedPageGroup(before, east!, policy)).toEqual({
      eligibleCount: 2,
      selectedCount: 1,
      checked: false,
      indeterminate: true,
      disabled: false,
    });
    const selected = toggleClassifiedPageGroup(before, east!, policy);
    expect(selected).toEqual({ selected: new Set(['e1', 'e2', 'e4', 'w1']), anchor: 'w1' });
    expect(summarizeClassifiedPageGroup(selected, east!, policy)).toMatchObject({
      checked: true,
      indeterminate: false,
    });
    const cleared = toggleClassifiedPageGroup(selected, east!, policy);
    expect(cleared).toEqual({ selected: new Set(['e4', 'w1']), anchor: 'w1' });

    const [otherPageEast] = classify([e4, e5]);
    expect(summarizeClassifiedPageGroup(cleared, otherPageEast!, policy)).toMatchObject({
      eligibleCount: 2,
      selectedCount: 1,
      indeterminate: true,
    });
    expect(toggleClassifiedPageGroup(cleared, otherPageEast!, policy).selected).toEqual(
      new Set(['e4', 'e5', 'w1']),
    );
  });

  it('never selects a classification key or cascades to a resource child', () => {
    const [east, collision] = classify([e1, record('c1', 'e1')]);
    const before: SelectionState = { selected: new Set() };
    expect(toggleClassifiedPageGroup(before, east!, context()).selected).toEqual(new Set(['e1']));
    expect(toggleClassifiedPageGroup(before, collision!, context()).selected).toEqual(
      new Set(['c1']),
    );
  });

  it('uses the current projection and excludes disabled IDs even when clearing a group', () => {
    const [stalePage] = classify([e1, record('e2', 'east', false), e3]);
    const [refreshedPage] = classify([e1, e2, e3]);
    const policy = context();
    const state: SelectionState = { selected: new Set(['e3']) };
    const first = toggleClassifiedPageGroup(state, stalePage!, policy);
    expect(first.selected).toEqual(new Set(['e1', 'e3']));
    expect(summarizeClassifiedPageGroup(first, refreshedPage!, policy)).toMatchObject({
      checked: false,
      indeterminate: true,
    });
    const second = toggleClassifiedPageGroup(first, refreshedPage!, policy);
    expect(toggleClassifiedPageGroup(second, refreshedPage!, policy).selected).toEqual(
      new Set(['e3']),
    );
  });

  it('declines empty, disabled-only, single-mode and off-mode scopes without a transition', () => {
    const [scope] = classify([e1]);
    const [empty] = classify([record('u1', 'unavailable', false)]);
    const state: SelectionState = { selected: new Set(['w1']), anchor: 'w1' };
    for (const [group, policy] of [
      [scope!, context('none')],
      [scope!, context('single')],
      [scope!, context('multiple', ['e1'])],
      [empty!, context()],
    ] as const) {
      expect(summarizeClassifiedPageGroup(state, group, policy).disabled).toBe(true);
      expect(toggleClassifiedPageGroup(state, group, policy)).toBe(state);
    }
  });
});
