import type { AbortSignalLike, GroupActionExecution, ResourceSource } from '../model/source.js';
import { groupActionReceiptMatches, groupActionRequest } from './group-revalidation.js';
import type { GroupActionRevalidationInput } from './group-revalidation.js';

export type GroupActionExecutionResult =
  | GroupActionExecution
  | {
      readonly status: 'not-dispatched';
      readonly reason: 'aborted' | 'stale' | 'not-confirmed' | 'unavailable';
    }
  | {
      readonly status: 'outcome-unknown';
      readonly reason: 'retired' | 'transport' | 'invalid-receipt';
    };

function dispatchBlocked(
  isCurrent: () => boolean,
  signal: AbortSignalLike,
): 'aborted' | 'stale' | undefined {
  if (signal.aborted) {
    return 'aborted';
  }
  try {
    return isCurrent() ? undefined : 'stale';
  } catch {
    return 'stale';
  }
}

/**
 * Dispatches one explicitly confirmed operation to a provider with atomic group-action support.
 * A local abort, retired generation or invalid receipt after dispatch cannot prove no effect.
 * The caller must reconcile an unknown outcome before attempting the action again.
 */
export async function executeGroupAction(
  source: Pick<ResourceSource<unknown>, 'executeGroupAction'>,
  input: GroupActionRevalidationInput,
  signal: AbortSignalLike,
): Promise<GroupActionExecutionResult> {
  const initiallyBlocked = dispatchBlocked(input.isCurrent, signal);
  if (initiallyBlocked !== undefined) {
    return { status: 'not-dispatched', reason: initiallyBlocked };
  }
  let request;
  try {
    request = groupActionRequest(input);
  } catch {
    return { status: 'not-dispatched', reason: 'not-confirmed' };
  }
  if (request === undefined) {
    return { status: 'not-dispatched', reason: 'not-confirmed' };
  }
  const execute = source.executeGroupAction;
  if (execute === undefined) {
    return { status: 'not-dispatched', reason: 'unavailable' };
  }
  const blocked = dispatchBlocked(input.isCurrent, signal);
  if (blocked !== undefined) {
    return { status: 'not-dispatched', reason: blocked };
  }
  const snapshot = request.snapshot;
  const ids = [...request.confirmedIds];
  let reply: GroupActionExecution;
  try {
    reply = await execute.call(source, request, signal);
  } catch {
    return {
      status: 'outcome-unknown',
      reason: dispatchBlocked(input.isCurrent, signal) === undefined ? 'transport' : 'retired',
    };
  }
  if (dispatchBlocked(input.isCurrent, signal) !== undefined) {
    return { status: 'outcome-unknown', reason: 'retired' };
  }
  if (typeof reply !== 'object' || reply === null) {
    return { status: 'outcome-unknown', reason: 'invalid-receipt' };
  }
  if (
    reply.status === 'changed' ||
    reply.status === 'expired' ||
    reply.status === 'forbidden' ||
    reply.status === 'unavailable'
  ) {
    return { status: reply.status };
  }
  if (reply.status !== 'applied' || !groupActionReceiptMatches(snapshot, ids, reply)) {
    return { status: 'outcome-unknown', reason: 'invalid-receipt' };
  }
  return { status: 'applied', snapshot, ids };
}
