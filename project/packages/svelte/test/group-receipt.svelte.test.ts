import type { GroupActionExecution, GroupActionRevalidationRequest } from '@wolfmcnally/hielo-core';
import { flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ALL_CAPABILITIES, createTestAbortHandle } from '../../core/test/controllable-source';
import { createResourceCollection } from '../src/lib/state/index';

const disconnects: (() => void)[] = [];
afterEach(() => disconnects.splice(0).forEach((disconnect) => disconnect()));

type Receipt = { operation: number; outcome: 'applied' | 'no-effect' };

function simulatedAdopter(firstOutcome?: Receipt['outcome']) {
  const receipts = new Map<number, Receipt>();
  const requests = new Map<number, GroupActionRevalidationRequest>();
  let lastOperation = 0;
  let recordedOperation: number | undefined;
  let effects = 0;

  // These are private application/provider fixtures. Hielo owns the confirmation and dispatch.
  const execute = vi.fn(
    async (request: GroupActionRevalidationRequest): Promise<GroupActionExecution> => {
      const operation = recordedOperation!;
      requests.set(operation, request);
      if (operation === 1 && firstOutcome !== undefined) settle(operation, firstOutcome);
      throw new Error('receipt lost');
    },
  );
  const lookup = vi.fn((operation: number, authorized: boolean): Receipt | undefined =>
    authorized ? receipts.get(operation) : undefined,
  );

  function settle(operation: number, outcome: Receipt['outcome']) {
    if (!receipts.has(operation)) {
      receipts.set(operation, { operation, outcome });
      if (outcome === 'applied') effects += 1;
    }
  }

  function reconcile(operation: number, authorized: boolean) {
    const receipt = lookup(operation, authorized);
    if (receipt === undefined || receipt.operation !== recordedOperation) return undefined;
    if (receipt.outcome === 'no-effect') recordedOperation = undefined;
    return receipt;
  }

  async function mount() {
    const collection = createResourceCollection<null>({
      source: {
        capabilities: ALL_CAPABILITIES,
        loadRoots: async () => ({ items: [] }),
        previewGroupSelection: async () => ({
          status: 'available',
          snapshot: 'snapshot',
          ids: ['A', 'C'],
          exhaustive: true,
        }),
        executeGroupAction: execute,
      },
      query: { initial: { text: 'F' } },
      selection: { mode: 'multiple' },
      createAbortHandle: createTestAbortHandle,
    });
    const disconnect = collection.connect();
    disconnects.push(disconnect);
    flushSync();
    collection.selectWholeGroup('G');
    await collection.previewSelectedGroup(2);
    return {
      collection,
      disconnect,
      review() {
        if (recordedOperation === undefined) collection.requestGroupAction('record');
      },
      async confirm() {
        if (recordedOperation !== undefined || collection.groupAction?.status !== 'confirmation') {
          return;
        }
        recordedOperation = ++lastOperation;
        await collection.confirmGroupAction();
      },
    };
  }

  return {
    execute,
    lookup,
    mount,
    reconcile,
    requests,
    settle,
    operation: () => recordedOperation!,
    effects: () => effects,
    separateOperation: () => ++lastOperation,
  };
}

describe('synthetic adopter ownership of grouped receipts', () => {
  it('blocks replacement dispatch until the exact authorized receipt is known and never repeats an applied operation', async () => {
    const adopter = simulatedAdopter('applied');
    const first = await adopter.mount();
    first.review();
    await first.confirm();
    const lost = adopter.operation();
    expect(first.collection.groupAction).toMatchObject({
      status: 'result',
      result: { status: 'outcome-unknown', reason: 'transport' },
    });
    first.disconnect();

    const sibling = adopter.separateOperation();
    adopter.requests.set(sibling, adopter.requests.get(lost)!);
    adopter.settle(sibling, 'no-effect');
    expect(adopter.requests.get(sibling)).toEqual(adopter.requests.get(lost));
    expect(sibling).not.toBe(lost);
    const replacement = await adopter.mount();
    expect(replacement.collection.canRequestGroupAction).toBe(true);
    expect(adopter.reconcile(sibling, true)).toBeUndefined();
    expect(adopter.reconcile(lost, false)).toBeUndefined();
    expect(adopter.reconcile(999, true)).toBeUndefined();
    replacement.review();
    await replacement.confirm();
    expect(replacement.collection.groupAction).toBeUndefined();
    expect(adopter.execute).toHaveBeenCalledTimes(1);
    expect(adopter.reconcile(lost, true)).toEqual({ operation: lost, outcome: 'applied' });
    replacement.review();
    await replacement.confirm();
    expect(adopter.execute).toHaveBeenCalledTimes(1);
    expect(adopter.effects()).toBe(1);
    expect(adopter.lookup).toHaveBeenCalledTimes(4);
  });

  it('allows only a fresh explicit confirmation after a definitive no-effect receipt', async () => {
    const adopter = simulatedAdopter();
    const first = await adopter.mount();
    first.review();
    await first.confirm();
    const lost = adopter.operation();
    first.disconnect();
    const replacement = await adopter.mount();
    expect(adopter.reconcile(lost, true)).toBeUndefined();
    replacement.review();
    await replacement.confirm();
    expect(adopter.execute).toHaveBeenCalledTimes(1);

    adopter.settle(lost, 'no-effect');
    expect(adopter.reconcile(lost, true)).toEqual({ operation: lost, outcome: 'no-effect' });
    await replacement.confirm();
    expect(adopter.execute).toHaveBeenCalledTimes(1);
    await replacement.collection.previewSelectedGroup(2);
    replacement.review();
    expect(replacement.collection.groupAction).toMatchObject({
      status: 'confirmation',
      ids: ['A', 'C'],
    });
    await replacement.confirm();
    const current = adopter.operation();
    expect(current).not.toBe(lost);
    expect(adopter.requests.get(current)).toEqual(adopter.requests.get(lost));
    expect(adopter.execute).toHaveBeenCalledTimes(2);
    expect(adopter.effects()).toBe(0);
  });
});
