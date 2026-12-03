import { describe, expect, it, vi } from 'vitest';

import { filterEquals, revalidateGroupAction } from '../src/index';
import type {
  GroupActionRevalidation,
  GroupActionRevalidationInput,
  GroupActionRevalidationRequest,
  GroupSelectionPreview,
} from '../src/index';
import { createTestAbortHandle } from './controllable-source';

const filter = { kind: 'compare', property: 'region', operator: '=', value: 'West' } as const;
const scope = { text: 'active', filter };
const preview = {
  status: 'available',
  snapshot: 'membership-v1',
  exhaustive: true,
  ids: ['A', 'C'],
  exactCount: 2,
} satisfies GroupSelectionPreview;

function acceptedInput(): GroupActionRevalidationInput {
  const request = { groupKey: 'West', scope, excludedIds: ['B'], limit: 4 };
  return {
    actionKey: 'inspect',
    accepted: {
      ...request,
      scope: { ...scope, filter: { ...filter } },
      snapshot: preview.snapshot,
    },
    confirmation: { actionKey: 'inspect', request, preview },
    isCurrent: () => true,
  };
}

function syntheticAuthority() {
  const authority = { matchingMembers: ['A', 'B', 'C'], allowed: true, snapshot: preview.snapshot };
  const provider = vi.fn(
    async (request: GroupActionRevalidationRequest): Promise<GroupActionRevalidation> => {
      if (!authority.allowed || request.actionKey !== 'inspect') {
        return { status: 'forbidden' };
      }
      if (request.snapshot !== authority.snapshot) {
        return { status: 'expired' };
      }
      if (
        request.groupKey !== 'West' ||
        request.scope.text !== scope.text ||
        !filterEquals(request.scope.filter, filter) ||
        request.excludedIds.length !== 1 ||
        request.excludedIds[0] !== 'B'
      ) {
        return { status: 'changed' };
      }
      const current = authority.matchingMembers.filter((id) => !request.excludedIds.includes(id));
      if (
        current.length !== request.confirmedIds.length ||
        !current.every((id) => request.confirmedIds.includes(id))
      ) {
        return { status: 'changed' };
      }
      return { status: 'confirmed', snapshot: request.snapshot, ids: [...current].reverse() };
    },
  );
  return { authority, provider, source: { revalidateGroupAction: provider } };
}

describe('read-only group action revalidation', () => {
  it('rechecks action permission, cloned scope, snapshot, exclusions and exact IDs together', async () => {
    const { provider, source } = syntheticAuthority();
    const input = acceptedInput();
    const { signal } = createTestAbortHandle();
    const result = await revalidateGroupAction(source, input, signal);
    expect(result).toEqual({ status: 'confirmed', snapshot: 'membership-v1', ids: ['A', 'C'] });
    expect(provider).toHaveBeenCalledExactlyOnceWith(
      {
        actionKey: 'inspect',
        groupKey: 'West',
        scope,
        snapshot: 'membership-v1',
        excludedIds: ['B'],
        confirmedIds: ['A', 'C'],
      },
      signal,
    );
    expect(provider.mock.calls[0]![0].scope.filter).not.toBe(input.accepted.scope.filter);
  });

  it('refuses permission changes, same-count member changes, and expiry without leaking IDs', async () => {
    const { authority, source } = syntheticAuthority();
    const input = acceptedInput();
    const { signal } = createTestAbortHandle();
    authority.allowed = false;
    await expect(revalidateGroupAction(source, input, signal)).resolves.toEqual({
      status: 'forbidden',
    });
    authority.allowed = true;
    authority.matchingMembers = ['A', 'B', 'D'];
    await expect(revalidateGroupAction(source, input, signal)).resolves.toEqual({
      status: 'changed',
    });
    authority.snapshot = 'membership-v2';
    await expect(revalidateGroupAction(source, input, signal)).resolves.toEqual({
      status: 'expired',
    });
  });

  it('does not call the provider for mismatched or incomplete confirmations', async () => {
    const { provider, source } = syntheticAuthority();
    const input = acceptedInput();
    const { accepted, confirmation } = input;
    const { signal } = createTestAbortHandle();
    const refusals: GroupActionRevalidationInput[] = [
      { ...input, actionKey: 'different-action' },
      { ...input, accepted: { ...accepted, groupKey: 'East' } },
      { ...input, accepted: { ...accepted, scope: { text: 'other' } } },
      {
        ...input,
        accepted: { ...accepted, scope: { ...scope, filter: { ...filter, value: 'East' } } },
      },
      { ...input, accepted: { ...accepted, excludedIds: [] } },
      { ...input, accepted: { ...accepted, snapshot: 'different-snapshot' } },
      {
        ...input,
        confirmation: { ...confirmation, request: { ...confirmation.request, snapshot: 'old' } },
      },
      { ...input, confirmation: { ...confirmation, preview: { ...preview, exhaustive: false } } },
      {
        ...input,
        confirmation: { ...confirmation, preview: { ...preview, ids: [], exactCount: 0 } },
      },
      { ...input, confirmation: { ...confirmation, preview: { status: 'expired' } } },
    ];
    const invalidIds: readonly string[] = [42] as unknown as readonly string[];
    refusals.push({
      ...input,
      accepted: { ...accepted, excludedIds: invalidIds },
      confirmation: {
        ...confirmation,
        request: { ...confirmation.request, excludedIds: invalidIds },
      },
    });
    for (const refusal of refusals) {
      await expect(revalidateGroupAction(source, refusal, signal)).resolves.toEqual({
        status: 'not-confirmed',
      });
    }
    expect(provider).not.toHaveBeenCalled();
    await expect(
      revalidateGroupAction(
        source,
        {
          ...input,
          confirmation: {
            ...confirmation,
            preview: { ...preview, ids: ['A', 'B'] },
          },
        },
        signal,
      ),
    ).resolves.toEqual({ status: 'not-confirmed' });
    expect(provider).not.toHaveBeenCalled();
    await expect(revalidateGroupAction({}, input, signal)).resolves.toEqual({
      status: 'unavailable',
    });
  });

  it.each([
    { status: 'confirmed', snapshot: 'different', ids: ['A', 'C'] },
    { status: 'confirmed', snapshot: preview.snapshot, ids: ['A', 'D'] },
    { status: 'confirmed', snapshot: preview.snapshot, ids: ['A', 'B'] },
    { status: 'confirmed', snapshot: preview.snapshot, ids: ['A', 'A'] },
  ] as const)('rejects a contradictory provider confirmation %j', async (reply) => {
    await expect(
      revalidateGroupAction(
        { revalidateGroupAction: async () => reply },
        acceptedInput(),
        createTestAbortHandle().signal,
      ),
    ).rejects.toThrow('group action revalidation changed the confirmed snapshot or targets');
  });

  it('prevents an identical but replaced accepted generation from returning authority', async () => {
    let generation = {};
    const old = generation;
    let settle: (reply: GroupActionRevalidation) => void = () => {};
    const provider = vi.fn(
      () => new Promise<GroupActionRevalidation>((resolve) => (settle = resolve)),
    );
    const source = { revalidateGroupAction: provider };
    const input = { ...acceptedInput(), isCurrent: () => generation === old };
    const { signal } = createTestAbortHandle();
    const pending = revalidateGroupAction(source, input, signal);
    generation = {};
    settle({ status: 'confirmed', snapshot: preview.snapshot, ids: ['A', 'C'] });
    await expect(pending).resolves.toEqual({ status: 'stale' });
    expect(signal.aborted).toBe(false);
    await expect(revalidateGroupAction(source, input, signal)).resolves.toEqual({
      status: 'stale',
    });
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it('does not publish a late provider response after cancellation', async () => {
    let settle: (reply: GroupActionRevalidation) => void = () => {};
    const source = {
      revalidateGroupAction: () =>
        new Promise<GroupActionRevalidation>((resolve) => (settle = resolve)),
    };
    const handle = createTestAbortHandle();
    const pending = revalidateGroupAction(source, acceptedInput(), handle.signal);
    const error = new Error('retired');
    handle.abort(error);
    settle({ status: 'confirmed', snapshot: preview.snapshot, ids: ['A', 'C'] });
    await expect(pending).rejects.toBe(error);
  });
});
