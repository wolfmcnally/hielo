import type {
  GroupActionExecution,
  GroupActionRevalidation,
  GroupActionRevalidationRequest,
} from '../packages/core/src/index';
import { cloneQuery, filterEquals } from '../packages/core/src/index';

interface OperationIdentity {
  readonly actor: string;
  readonly operationId: string;
}

interface Receipt extends OperationIdentity {
  readonly request: GroupActionRevalidationRequest;
  readonly outcome: GroupActionExecution;
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === right.length &&
    new Set(left).size === left.length &&
    left.every((id) => right.includes(id))
  );
}

function sameScope(
  left: GroupActionRevalidationRequest['scope'],
  right: GroupActionRevalidationRequest['scope'],
): boolean {
  return left.text === right.text && filterEquals(left.filter, right.filter);
}

export function matchesGroupOperationReceipt(
  receipt: Receipt,
  identity: OperationIdentity,
  request: GroupActionRevalidationRequest,
): boolean {
  const recorded = receipt.request;
  return (
    receipt.actor === identity.actor &&
    receipt.operationId === identity.operationId &&
    recorded.actionKey === request.actionKey &&
    recorded.groupKey === request.groupKey &&
    recorded.snapshot === request.snapshot &&
    sameScope(recorded.scope, request.scope) &&
    sameIds(recorded.excludedIds, request.excludedIds) &&
    sameIds(recorded.confirmedIds, request.confirmedIds)
  );
}

/** In-memory provider authority shared by independent client connections. */
export function createGroupOperationJournal(
  initial: Omit<GroupActionRevalidationRequest, 'confirmedIds'> & {
    readonly actor: string;
    readonly members: readonly string[];
  },
) {
  const state = {
    permitted: true,
    snapshot: initial.snapshot,
    scope: cloneQuery(initial.scope),
    excludedIds: [...initial.excludedIds],
    currentMembers: [...initial.members],
    effects: [] as string[][],
  };
  const receipts = new Map<string, Receipt>();

  function check(args: GroupActionRevalidationRequest): GroupActionRevalidation {
    if (!state.permitted || args.actionKey !== initial.actionKey) {
      return { status: 'forbidden' };
    }
    if (args.snapshot !== state.snapshot) {
      return { status: 'expired' };
    }
    if (
      args.groupKey !== initial.groupKey ||
      !sameScope(args.scope, state.scope) ||
      !sameIds(args.excludedIds, state.excludedIds)
    ) {
      return { status: 'changed' };
    }
    const current = state.currentMembers.filter((id) => !args.excludedIds.includes(id));
    if (!sameIds(current, args.confirmedIds)) {
      return { status: 'changed' };
    }
    return { status: 'confirmed', snapshot: args.snapshot, ids: current };
  }

  function apply(args: GroupActionRevalidationRequest): GroupActionExecution {
    const outcome = check(args);
    if (outcome.status !== 'confirmed') {
      return outcome;
    }
    state.effects.push([...outcome.ids]);
    return { status: 'applied', snapshot: outcome.snapshot, ids: [...outcome.ids].reverse() };
  }

  function connect(identity: OperationIdentity, deliver = (receipt: Receipt) => receipt) {
    function lookup(args: GroupActionRevalidationRequest): Receipt | undefined {
      const receipt = receipts.get(identity.operationId);
      if (
        state.permitted &&
        receipt !== undefined &&
        matchesGroupOperationReceipt(receipt, identity, args)
      ) {
        return receipt;
      }
      return undefined;
    }

    return {
      lookup,
      source: {
        async executeGroupAction(
          args: GroupActionRevalidationRequest,
        ): Promise<GroupActionExecution> {
          if (!state.permitted || identity.actor !== initial.actor) {
            return { status: 'forbidden' };
          }
          const recorded = receipts.get(identity.operationId);
          if (recorded !== undefined && !matchesGroupOperationReceipt(recorded, identity, args)) {
            return { status: 'changed' };
          }
          // In this double the authority check, effect and journal write are synchronous.
          const receipt = recorded ?? {
            ...identity,
            request: {
              ...args,
              scope: cloneQuery(args.scope),
              excludedIds: [...args.excludedIds],
              confirmedIds: [...args.confirmedIds],
            },
            outcome: apply(args),
          };
          receipts.set(identity.operationId, receipt);
          const reply = deliver(receipt);
          if (!matchesGroupOperationReceipt(reply, identity, args)) {
            throw new Error('Reply does not belong to this operation');
          }
          return reply.outcome;
        },
      },
    };
  }

  return { state, check, apply, connect };
}
