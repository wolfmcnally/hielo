import type {
  GroupActionExecution,
  GroupActionRevalidationRequest,
  ResourceSource,
} from '@wolfmcnally/hielo-core';
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ALL_CAPABILITIES, createTestAbortHandle } from '../../core/test/controllable-source';
import { createResourceCollection } from '../src/lib/state/index';
import type { RemoteGroupSelection } from '../src/lib/state/index';

const disconnects: (() => void)[] = [];
afterEach(() => disconnects.splice(0).forEach((disconnect) => disconnect()));

function fixture(
  execute = vi.fn(
    async (request: GroupActionRevalidationRequest): Promise<GroupActionExecution> => ({
      status: 'applied',
      snapshot: request.snapshot,
      ids: request.confirmedIds,
    }),
  ),
) {
  const authority = { partial: false };
  const source: ResourceSource<null> = {
    capabilities: ALL_CAPABILITIES,
    loadRoots: async () => ({ items: [{ id: 'visible', value: null }] }),
    previewGroupSelection: async ({ excludedIds }) => ({
      status: 'available',
      snapshot: 'snapshot',
      ids: (authority.partial ? ['A'] : ['A', 'B', 'C']).filter((id) => !excludedIds.includes(id)),
      exhaustive: !authority.partial,
    }),
    executeGroupAction: execute,
  };
  let owned = $state.raw<RemoteGroupSelection>();
  const collection = createResourceCollection({
    source,
    query: { initial: { text: 'F' } },
    selection: { mode: 'multiple' },
    groupSelection: { value: () => owned },
    onGroupSelectionChange: (next) => {
      owned = next;
    },
    createAbortHandle: createTestAbortHandle,
  });
  const disconnect = collection.connect();
  disconnects.push(disconnect);
  flushSync();
  return {
    authority,
    collection,
    disconnect,
    execute,
    replace: (next: RemoteGroupSelection) => {
      owned = next;
    },
  };
}

describe('group action collection adapter', () => {
  it('requires exact preview, supports cancel, and consumes confirmed proof after one call', async () => {
    const { authority, collection, execute } = fixture();
    expect(collection.canExecuteGroupAction).toBe(true);
    expect(collection.canRequestGroupAction).toBe(false);
    collection.selectWholeGroup('G');
    authority.partial = true;
    await collection.previewSelectedGroup(4);
    expect(collection.groupPreview).toMatchObject({ exhaustive: false });
    collection.requestGroupAction('record');
    await collection.confirmGroupAction();
    expect(execute).not.toHaveBeenCalled();

    authority.partial = false;
    collection.excludeGroupMember('B');
    await collection.previewSelectedGroup(4);
    expect(collection.canRequestGroupAction).toBe(true);
    collection.requestGroupAction('record');
    expect(collection.groupAction).toEqual({
      status: 'confirmation',
      actionKey: 'record',
      groupKey: 'G',
      ids: ['A', 'C'],
    });
    collection.cancelGroupAction();
    expect(collection.groupAction).toBeUndefined();
    expect(execute).not.toHaveBeenCalled();
    collection.requestGroupAction('record');
    const pending = collection.confirmGroupAction();
    await collection.confirmGroupAction();
    await pending;
    expect(execute).toHaveBeenCalledExactlyOnceWith(
      {
        actionKey: 'record',
        groupKey: 'G',
        scope: { text: 'F' },
        snapshot: 'snapshot',
        excludedIds: ['B'],
        confirmedIds: ['A', 'C'],
      },
      expect.anything(),
    );
    expect(collection.groupAction).toMatchObject({
      status: 'result',
      result: { status: 'applied', ids: ['A', 'C'] },
    });
    expect(collection.canRequestGroupAction).toBe(false);
    expect(collection.selection.selected.size).toBe(0);
    collection.requestGroupAction('record');
    await collection.confirmGroupAction();
    expect(execute).toHaveBeenCalledTimes(1);
    await collection.previewSelectedGroup(4);
    expect(collection.canRequestGroupAction).toBe(true);
  });

  it('retires an unconfirmed proposal on accepted group replacement without dispatching', async () => {
    const { collection, execute, replace } = fixture();
    collection.selectWholeGroup('G');
    await collection.previewSelectedGroup(4);
    collection.requestGroupAction('record');
    replace({ ...collection.groupSelection! });
    expect(collection.groupAction).toBeUndefined();
    await collection.confirmGroupAction();
    expect(execute).not.toHaveBeenCalled();
  });

  it.each(['filter', 'disconnect'] as const)(
    'preserves unknown after an in-flight action is retired by %s and ignores its receipt',
    async (retirement) => {
      let settle: (result: GroupActionExecution) => void = () => {};
      let syntheticCount = 0;
      const provider = vi.fn((request: GroupActionRevalidationRequest) => {
        syntheticCount += Number(request.confirmedIds.length > 0);
        return new Promise<GroupActionExecution>((resolve) => {
          settle = resolve;
        });
      });
      const { collection, disconnect } = fixture(provider);
      collection.selectWholeGroup('G');
      await collection.previewSelectedGroup(4);
      collection.requestGroupAction('record');
      const pending = collection.confirmGroupAction();
      expect(collection.groupAction).toMatchObject({ status: 'pending' });
      expect(syntheticCount).toBe(1);
      collection.requestGroupAction('new');
      await collection.previewSelectedGroup(4);
      expect(collection.groupAction).toMatchObject({ status: 'pending', actionKey: 'record' });
      if (retirement === 'filter') {
        collection.setQuery({ text: 'new' });
      } else {
        disconnect();
      }
      expect(collection.groupAction).toMatchObject({
        status: 'result',
        result: { status: 'outcome-unknown', reason: 'retired' },
      });
      settle({ status: 'applied', snapshot: 'snapshot', ids: ['A', 'B', 'C'] });
      await pending;

      if (retirement === 'filter') {
        collection.setQuery({ text: 'F' });
        collection.selectWholeGroup('G');
        await collection.previewSelectedGroup(4);
        expect(collection.groupPreview).toMatchObject({ exhaustive: true });
      }
      expect(collection.canRequestGroupAction).toBe(false);
      collection.requestGroupAction('new');
      await collection.confirmGroupAction();
      expect(collection.groupAction).toMatchObject({
        status: 'result',
        result: { status: 'outcome-unknown', reason: 'retired' },
      });
      expect(provider).toHaveBeenCalledTimes(1);
      expect(syntheticCount).toBe(1);
    },
  );
});
