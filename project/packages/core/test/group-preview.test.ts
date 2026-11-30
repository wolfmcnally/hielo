import { describe, expect, it, vi } from 'vitest';

import type {
  CollectionQuery,
  GroupSelectionPreview,
  GroupSelectionPreviewRequest,
  ResourceSource,
} from '../src/index';
import { previewGroupSelection } from '../src/index';
import { ALL_CAPABILITIES, createTestAbortHandle } from './controllable-source';

const filter = { kind: 'compare', property: 'window', operator: '=', value: 'F' } as const;
const query: CollectionQuery = {
  text: 'matching',
  filter,
  sort: [{ columnId: 'name', direction: 'asc' }],
  page: { kind: 'offset', index: 2, size: 10 },
};
const request: GroupSelectionPreviewRequest = {
  groupKey: 'G',
  scope: query,
  excludedIds: [],
  limit: 2,
};

const available = (
  ids: readonly string[],
  fields: Partial<Extract<GroupSelectionPreview, { status: 'available' }>> = {},
): GroupSelectionPreview => ({
  status: 'available',
  snapshot: 'captured-F',
  ids,
  exhaustive: true,
  ...fields,
});

describe('remote classified group preview', () => {
  it('continues the captured scope and previews authoritative A/C without loading C', async () => {
    const loadRoots = vi.fn(async () => ({ items: [{ id: 'A', value: null }] }));
    const loadChildren = vi.fn(async () => ({ items: [] }));
    // Under the provider's filter, only A/B/C are eligible. D belongs to the group outside F.
    const operation = vi.fn(async (input: GroupSelectionPreviewRequest) => {
      expect(input.groupKey).toBe('G');
      expect(input.scope).toEqual({ text: 'matching', filter });
      expect(input.scope.filter).not.toBe(filter);
      const ids = ['A', 'B', 'C'].filter((id) => !input.excludedIds.includes(id));
      return available(ids.slice(0, input.limit), { exhaustive: ids.length <= input.limit });
    });
    const source: ResourceSource<null> = {
      capabilities: ALL_CAPABILITIES,
      loadRoots,
      loadChildren,
      previewGroupSelection: operation,
    };
    const { signal } = createTestAbortHandle();
    const original = await previewGroupSelection(source, { ...request, limit: 3 }, signal);
    expect(original).toEqual(available(['A', 'B', 'C'], { exactCount: 3 }));
    expect(operation).toHaveBeenNthCalledWith(
      1,
      { groupKey: 'G', scope: { text: 'matching', filter }, excludedIds: [], limit: 3 },
      signal,
    );

    const next = await previewGroupSelection(
      source,
      { ...request, snapshot: 'captured-F', excludedIds: ['B', 'B'] },
      signal,
    );
    expect(next).toEqual(available(['A', 'C'], { exactCount: 2 }));
    expect(operation).toHaveBeenNthCalledWith(
      2,
      {
        groupKey: 'G',
        scope: { text: 'matching', filter },
        snapshot: 'captured-F',
        excludedIds: ['B'],
        limit: 2,
      },
      signal,
    );
    expect(loadRoots).not.toHaveBeenCalled();
    expect(loadChildren).not.toHaveBeenCalled();
  });

  it('keeps truncated previews partial whether the exact count is known or unknown', async () => {
    const { signal } = createTestAbortHandle();
    const source = {
      previewGroupSelection: vi
        .fn<NonNullable<ResourceSource<null>['previewGroupSelection']>>()
        .mockResolvedValueOnce(available(['A'], { exhaustive: false, exactCount: 2 }))
        .mockResolvedValueOnce(available(['A'], { exhaustive: false })),
    };
    const next = { ...request, snapshot: 'captured-F', excludedIds: ['B'] };
    expect(await previewGroupSelection(source, next, signal)).toEqual(
      available(['A'], { exhaustive: false, exactCount: 2 }),
    );
    const unknown = await previewGroupSelection(source, next, signal);
    expect(unknown).toEqual(available(['A'], { exhaustive: false }));
    expect(unknown).not.toHaveProperty('exactCount');
  });

  it('keeps missing capability, unavailable authority, and expiry explicit', async () => {
    const { signal } = createTestAbortHandle();
    expect(await previewGroupSelection({}, request, signal)).toEqual({ status: 'unavailable' });
    const source = {
      previewGroupSelection: vi
        .fn<NonNullable<ResourceSource<null>['previewGroupSelection']>>()
        .mockResolvedValueOnce({ status: 'unavailable' })
        .mockResolvedValueOnce({ status: 'expired' }),
    };
    expect(await previewGroupSelection(source, request, signal)).toEqual({
      status: 'unavailable',
    });
    expect(
      await previewGroupSelection(source, { ...request, snapshot: 'captured-F' }, signal),
    ).toEqual({ status: 'expired' });
    expect(source.previewGroupSelection).toHaveBeenCalledTimes(2);
  });

  it.each([0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rejects an invalid bound %s before calling the source',
    async (limit) => {
      const operation = vi.fn();
      const { signal } = createTestAbortHandle();
      await expect(
        previewGroupSelection({ previewGroupSelection: operation }, { ...request, limit }, signal),
      ).rejects.toThrow(/positive safe integer/);
      expect(operation).not.toHaveBeenCalled();
    },
  );

  it.each<[unknown, RegExp]>([
    [null, /invalid group selection preview/],
    [{ status: 'unexpected' }, /invalid group selection preview/],
    [
      { status: 'available', snapshot: 'captured-F', ids: ['A'] },
      /invalid group selection preview/,
    ],
    [available(['A', 'C', 'D']), /exceeded the requested limit/],
    [available(['A', 'A']), /duplicate or excluded ID/],
    [available(['A', 'B']), /duplicate or excluded ID/],
    [{ ...available(['A']), ids: [42] }, /invalid, duplicate or excluded ID/],
    [available(['A', 'C'], { exhaustive: false, exactCount: 1 }), /invalid exact count/],
    [available(['A', 'C'], { exactCount: 3 }), /invalid exact count/],
    [available(['A'], { exactCount: Infinity }), /invalid exact count/],
    [available(['A'], { snapshot: 'new-F' }), /changed the snapshot/],
  ])('rejects a malformed or wrong-snapshot reply %#', async (reply, error) => {
    const source = {
      previewGroupSelection: async () => reply as GroupSelectionPreview,
    };
    const { signal } = createTestAbortHandle();
    await expect(
      previewGroupSelection(
        source,
        { ...request, snapshot: 'captured-F', excludedIds: ['B'] },
        signal,
      ),
    ).rejects.toThrow(error);
  });

  it('declines an already retired signal without invoking the provider', async () => {
    const operation = vi.fn();
    const { signal, abort } = createTestAbortHandle();
    abort(new Error('retired scope'));
    await expect(
      previewGroupSelection({ previewGroupSelection: operation }, request, signal),
    ).rejects.toBe(signal.reason);
    expect(operation).not.toHaveBeenCalled();
  });

  it.each(['settlement', 'rejection'])(
    'disregards a late provider %s after abort',
    async (kind) => {
      const { signal, abort } = createTestAbortHandle();
      let settle!: (reply: GroupSelectionPreview) => void;
      let reject!: (reason: unknown) => void;
      const result = new Promise<GroupSelectionPreview>((resolve, fail) => {
        settle = resolve;
        reject = fail;
      });
      const operation = vi.fn(() => result);
      const preview = previewGroupSelection({ previewGroupSelection: operation }, request, signal);
      expect(operation).toHaveBeenCalledTimes(1);
      abort(new Error('retired scope'));
      if (kind === 'settlement') {
        settle(available(['A', 'C']));
      } else {
        reject(new Error('obsolete provider failure'));
      }
      await expect(preview).rejects.toBe(signal.reason);
    },
  );

  it('propagates an active provider failure without fabricating a result', async () => {
    const { signal } = createTestAbortHandle();
    const failure = new Error('provider failed');
    const operation = vi.fn().mockRejectedValue(failure);
    await expect(
      previewGroupSelection({ previewGroupSelection: operation }, request, signal),
    ).rejects.toBe(failure);
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
