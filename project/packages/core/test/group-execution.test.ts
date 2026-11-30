import { describe, expect, it, vi } from 'vitest';

import { createGroupOperationJournal } from '../../../fixtures/group-operation-journal';
import { executeGroupAction, revalidateGroupAction } from '../src/index';
import type {
  GroupActionExecution,
  GroupActionRevalidationInput,
  GroupActionRevalidationRequest,
  ResourceSource,
} from '../src/index';
import { createTestAbortHandle } from './controllable-source';

const scope = {
  text: 'active',
  filter: { kind: 'compare', property: 'region', operator: '=', value: 'West' },
} as const;
const snapshot = 'confirmed-members';
const actionKey = 'count-in-test';
const request = { groupKey: 'West', scope, excludedIds: ['B'], limit: 3 } as const;
const checkedIds = ['A', 'C'];
const actor = 'operator';
const operation = { actor, operationId: 'operation-1' };
const confirmedRequest = {
  actionKey,
  groupKey: request.groupKey,
  scope,
  snapshot,
  excludedIds: request.excludedIds,
  confirmedIds: checkedIds,
} satisfies GroupActionRevalidationRequest;

function confirmation(
  isCurrent = () => true,
  revision: string = snapshot,
): GroupActionRevalidationInput {
  return {
    actionKey,
    accepted: { ...request, snapshot: revision },
    confirmation: {
      actionKey,
      request,
      preview: { status: 'available', snapshot: revision, ids: checkedIds, exhaustive: true },
    },
    isCurrent,
  };
}

function providerJournal() {
  return createGroupOperationJournal({
    ...request,
    actor,
    actionKey,
    snapshot,
    members: ['A', 'B', 'C'],
  });
}

function syntheticProvider() {
  const { state, apply, check } = providerJournal();
  return {
    state,
    apply,
    source: {
      executeGroupAction: vi.fn(async (args: GroupActionRevalidationRequest) => apply(args)),
      revalidateGroupAction: vi.fn(async (args: GroupActionRevalidationRequest) => check(args)),
    },
  };
}

describe('atomic grouped action provider contract', () => {
  it('calls one provider operation with the exact confirmed scope and observes one fixture effect', async () => {
    const { source, state } = syntheticProvider();
    const signal = createTestAbortHandle().signal;
    const result = await executeGroupAction(source, confirmation(), signal);
    expect(result).toEqual({ status: 'applied', snapshot, ids: checkedIds });
    expect(state.effects).toEqual([checkedIds]);
    expect(source.executeGroupAction).toHaveBeenCalledExactlyOnceWith(confirmedRequest, signal);
    expect(source.revalidateGroupAction).not.toHaveBeenCalled();
    expect(source.executeGroupAction.mock.calls[0]![0].scope.filter).not.toBe(scope.filter);
  });

  it('honors atomic membership and permission refusals even after successful read revalidation', async () => {
    const { source, state } = syntheticProvider();
    const signal = createTestAbortHandle().signal;
    const input = confirmation();
    await expect(revalidateGroupAction(source, input, signal)).resolves.toMatchObject({
      status: 'confirmed',
    });
    state.currentMembers = ['A', 'B', 'D'];
    await expect(executeGroupAction(source, input, signal)).resolves.toEqual({ status: 'changed' });
    state.currentMembers = ['A', 'B', 'C'];
    state.excludedIds = ['D'];
    await expect(executeGroupAction(source, input, signal)).resolves.toEqual({ status: 'changed' });
    state.excludedIds = ['B'];
    state.snapshot = 'expired-view';
    await expect(executeGroupAction(source, input, signal)).resolves.toEqual({ status: 'expired' });
    state.snapshot = snapshot;
    state.permitted = false;
    await expect(executeGroupAction(source, input, signal)).resolves.toEqual({
      status: 'forbidden',
    });
    expect(state.effects).toEqual([]);
    expect(source.executeGroupAction).toHaveBeenCalledTimes(4);
  });

  it('does not dispatch for unavailable, aborted, stale or mismatched local confirmation', async () => {
    const { source, state } = syntheticProvider();
    const handle = createTestAbortHandle();
    const input = confirmation();
    const refused = { ...input, accepted: { ...input.accepted, excludedIds: [] } };
    await expect(executeGroupAction({}, input, handle.signal)).resolves.toEqual({
      status: 'not-dispatched',
      reason: 'unavailable',
    });
    await expect(executeGroupAction(source, refused, handle.signal)).resolves.toEqual({
      status: 'not-dispatched',
      reason: 'not-confirmed',
    });
    await expect(
      executeGroupAction(
        source,
        confirmation(() => false),
        handle.signal,
      ),
    ).resolves.toEqual({
      status: 'not-dispatched',
      reason: 'stale',
    });
    let checks = 0;
    await expect(
      executeGroupAction(
        source,
        confirmation(() => ++checks === 1),
        handle.signal,
      ),
    ).resolves.toEqual({ status: 'not-dispatched', reason: 'stale' });
    handle.abort();
    await expect(executeGroupAction(source, input, handle.signal)).resolves.toEqual({
      status: 'not-dispatched',
      reason: 'aborted',
    });
    expect(source.executeGroupAction).not.toHaveBeenCalled();
    expect(state.effects).toEqual([]);
  });

  it.each(['generation', 'abort'] as const)(
    'ignores a late applied receipt after %s changes without claiming its effect was rolled back',
    async (retirement) => {
      const { apply, state } = syntheticProvider();
      let generation = {};
      const active = generation;
      const handle = createTestAbortHandle();
      let settle = () => {};
      const provider = vi.fn(
        (args: GroupActionRevalidationRequest) =>
          new Promise<GroupActionExecution>((resolve) => {
            const durableResult = apply(args);
            settle = () => resolve(durableResult);
          }),
      );
      const source = { executeGroupAction: provider };
      const pending = executeGroupAction(
        source,
        confirmation(() => generation === active),
        handle.signal,
      );
      expect(state.effects).toEqual([checkedIds]);
      if (retirement === 'generation') {
        generation = {};
      } else {
        handle.abort();
      }
      settle();
      await expect(pending).resolves.toEqual({ status: 'outcome-unknown', reason: 'retired' });
      expect(provider).toHaveBeenCalledTimes(1);
      expect(state.effects).toEqual([checkedIds]);
    },
  );

  it('reports an unknown outcome when the reply names different targets from the effect', async () => {
    const { apply, state } = syntheticProvider();
    const execute = vi.fn(
      async (args: GroupActionRevalidationRequest): Promise<GroupActionExecution> => {
        apply(args);
        return { status: 'applied', snapshot: args.snapshot, ids: ['A', 'D'] };
      },
    );
    const result = await executeGroupAction(
      { executeGroupAction: execute },
      confirmation(),
      createTestAbortHandle().signal,
    );
    expect(result).toEqual({ status: 'outcome-unknown', reason: 'invalid-receipt' });
    expect(state.effects).toEqual([checkedIds]);
    expect(execute).toHaveBeenCalledTimes(1);
  });
});

function groupActionController(source: Pick<ResourceSource<unknown>, 'executeGroupAction'>) {
  const handle = createTestAbortHandle();
  return {
    confirm: (input = confirmation()) => executeGroupAction(source, input, handle.signal),
    dispose: () => handle.abort(),
  };
}

describe('whole-group provider journal', () => {
  it('recovers a lost applied reply across controller replacement without executing again', async () => {
    const { connect, state } = providerJournal();
    const original = connect(operation, () => {
      throw new Error('lost reply');
    });
    const execute = vi.spyOn(original.source, 'executeGroupAction');
    const controller = groupActionController(original.source);
    await expect(controller.confirm()).resolves.toEqual({
      status: 'outcome-unknown',
      reason: 'transport',
    });
    expect(execute).toHaveBeenCalledTimes(1);
    expect(state.effects).toEqual([checkedIds]);

    controller.dispose();
    const replacement = connect(operation);
    const replacementController = groupActionController(replacement.source);
    const replacementExecute = vi.spyOn(replacement.source, 'executeGroupAction');
    expect(replacement.lookup(confirmedRequest)).toEqual({
      ...operation,
      request: confirmedRequest,
      outcome: { status: 'applied', snapshot, ids: ['C', 'A'] },
    });
    expect(replacementExecute).not.toHaveBeenCalled();
    expect(state.effects).toEqual([checkedIds]);

    // A delivery repeated under the original ID returns its receipt without another effect.
    await expect(replacementController.confirm()).resolves.toEqual({
      status: 'applied',
      snapshot,
      ids: checkedIds,
    });
    expect(replacementExecute).toHaveBeenCalledTimes(1);
    expect(state.effects, 'Duplicate delivery repeated the provider effect').toEqual([checkedIds]);
    state.snapshot = 'later-revision';
    expect(replacement.lookup(confirmedRequest)?.outcome.status).toBe('applied');
  });

  it('requires the exact operation, actor, revision and targets to recover a receipt', async () => {
    const { connect, state } = providerJournal();
    const original = connect(operation);
    const otherActor = connect({ ...operation, actor: 'another-actor' });
    const sibling = connect({ ...operation, operationId: 'operation-10' });
    const { signal } = createTestAbortHandle();
    const applied = await executeGroupAction(original.source, confirmation(), signal);
    expect(applied).toMatchObject({ status: 'applied' });
    await expect(executeGroupAction(otherActor.source, confirmation(), signal)).resolves.toEqual({
      status: 'forbidden',
    });
    expect(
      otherActor.lookup(confirmedRequest),
      'The lookup exposed another actor’s receipt',
    ).toBeUndefined();
    expect(sibling.lookup(confirmedRequest)).toBeUndefined();
    expect(original.lookup({ ...confirmedRequest, snapshot: 'another-revision' })).toBeUndefined();
    expect(original.lookup({ ...confirmedRequest, confirmedIds: ['A', 'D'] })).toBeUndefined();
    expect(original.lookup({ ...confirmedRequest, excludedIds: ['D'] })).toBeUndefined();
    expect(state.effects).toEqual([checkedIds]);

    // The sibling reply has the same public outcome; only its operation ID differs.
    const wrongReply = connect({ ...operation, operationId: 'operation-10' }, () =>
      original.lookup(confirmedRequest)!,
    );
    await expect(executeGroupAction(wrongReply.source, confirmation(), signal)).resolves.toEqual({
      status: 'outcome-unknown',
      reason: 'transport',
    });
    expect(sibling.lookup(confirmedRequest)).toMatchObject({
      operationId: 'operation-10',
      outcome: { status: 'applied', snapshot, ids: ['C', 'A'] },
    });
    state.permitted = false;
    expect(original.lookup(confirmedRequest)).toBeUndefined();
    expect(state.effects).toEqual([checkedIds, checkedIds]);
  });

  it('records a stale refusal with no effect and requires fresh confirmation for a new operation', async () => {
    const { connect, state } = providerJournal();
    const accepted = confirmation();
    state.snapshot = 'fresh-revision';
    const original = connect(operation, () => {
      throw new Error('lost refusal');
    });
    const controller = groupActionController(original.source);
    await expect(controller.confirm(accepted)).resolves.toEqual({
      status: 'outcome-unknown',
      reason: 'transport',
    });
    controller.dispose();
    const replacement = connect(operation);
    const replacementController = groupActionController(replacement.source);
    expect(replacement.lookup(confirmedRequest)?.outcome).toEqual({ status: 'expired' });
    expect(state.effects).toEqual([]);

    const fresh = confirmation(() => true, state.snapshot);
    await expect(replacementController.confirm(fresh)).resolves.toEqual({
      status: 'changed',
    });
    expect(replacement.lookup(confirmedRequest)?.outcome).toEqual({ status: 'expired' });
    expect(state.effects).toEqual([]);

    const next = connect({ ...operation, operationId: 'operation-2' });
    const freshRequest = { ...confirmedRequest, snapshot: state.snapshot };
    await expect(groupActionController(next.source).confirm(fresh)).resolves.toEqual({
      status: 'applied',
      snapshot: state.snapshot,
      ids: checkedIds,
    });
    expect(next.lookup(freshRequest)?.outcome.status).toBe('applied');
    expect(state.effects).toEqual([checkedIds]);
  });
});
