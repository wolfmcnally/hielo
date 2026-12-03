import { filterEquals } from '../filter/evaluate.js';
import type {
  AbortSignalLike,
  GroupActionRevalidation,
  GroupActionRevalidationRequest,
  GroupSelectionPreview,
  GroupSelectionPreviewRequest,
  ResourceSource,
} from '../model/source.js';
import { checkedPreview, cloneGroupScope } from './group-preview.js';

export interface GroupActionRevalidationInput {
  readonly actionKey: string;
  /** The currently accepted group-only intent and its snapshot. */
  readonly accepted: Pick<
    GroupActionRevalidationRequest,
    'groupKey' | 'scope' | 'snapshot' | 'excludedIds'
  >;
  /** The exact provider request and preview presented at confirmation. */
  readonly confirmation: {
    readonly actionKey: string;
    readonly request: GroupSelectionPreviewRequest;
    readonly preview: GroupSelectionPreview;
  };
  /** Whether the owning controller still accepts this generation. */
  readonly isCurrent: () => boolean;
}

export type GroupActionRevalidationResult =
  GroupActionRevalidation | { readonly status: 'not-confirmed' | 'stale' };

function sameIds(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const id of a) {
    if (!b.has(id)) {
      return false;
    }
  }
  return true;
}

/** Shared validation of the local confirmation before any provider call. */
export function groupActionRequest({
  actionKey,
  accepted,
  confirmation,
}: GroupActionRevalidationInput): GroupActionRevalidationRequest | undefined {
  const { request, preview } = confirmation;
  if (
    !Array.isArray(accepted.excludedIds) ||
    !Array.isArray(request.excludedIds) ||
    [...accepted.excludedIds, ...request.excludedIds].some((id) => typeof id !== 'string')
  ) {
    return undefined;
  }
  const excluded = new Set(accepted.excludedIds);
  if (
    actionKey.trim() === '' ||
    actionKey !== confirmation.actionKey ||
    request.groupKey !== accepted.groupKey ||
    (request.scope.text ?? '') !== (accepted.scope.text ?? '') ||
    !filterEquals(request.scope.filter, accepted.scope.filter) ||
    (request.snapshot !== undefined && request.snapshot !== accepted.snapshot) ||
    !sameIds(excluded, new Set(request.excludedIds)) ||
    preview.status !== 'available' ||
    !preview.exhaustive ||
    preview.snapshot !== accepted.snapshot
  ) {
    return undefined;
  }
  if (!Number.isSafeInteger(request.limit) || request.limit < 1) {
    return undefined;
  }
  let confirmed: GroupSelectionPreview;
  try {
    confirmed = checkedPreview(preview, request.limit, excluded, accepted.snapshot);
  } catch {
    return undefined;
  }
  if (confirmed.status !== 'available' || confirmed.ids.length === 0) {
    return undefined;
  }
  return {
    actionKey,
    groupKey: accepted.groupKey,
    scope: cloneGroupScope(accepted.scope),
    snapshot: accepted.snapshot,
    excludedIds: [...excluded],
    confirmedIds: [...confirmed.ids],
  };
}

export function groupActionReceiptMatches(
  snapshot: string,
  ids: readonly string[],
  receipt: { readonly snapshot: string; readonly ids: readonly string[] },
): boolean {
  return (
    receipt.snapshot === snapshot &&
    Array.isArray(receipt.ids) &&
    receipt.ids.length === ids.length &&
    sameIds(new Set(ids), new Set(receipt.ids))
  );
}

/**
 * Performs a read-only authorization and membership check for one confirmed group action.
 * The caller supplies an accepted-generation check as well as the abort signal.
 */
export async function revalidateGroupAction(
  source: Pick<ResourceSource<unknown>, 'revalidateGroupAction'>,
  input: GroupActionRevalidationInput,
  signal: AbortSignalLike,
): Promise<GroupActionRevalidationResult> {
  const { isCurrent } = input;
  if (signal.aborted) {
    throw signal.reason;
  }
  if (!isCurrent()) {
    return { status: 'stale' };
  }
  const request = groupActionRequest(input);
  if (request === undefined) {
    return { status: 'not-confirmed' };
  }
  if (source.revalidateGroupAction === undefined) {
    return { status: 'unavailable' };
  }

  const snapshot = request.snapshot;
  const ids = [...request.confirmedIds];
  let reply: GroupActionRevalidation;
  try {
    reply = await source.revalidateGroupAction(request, signal);
  } catch (error) {
    if (signal.aborted) {
      throw signal.reason;
    }
    if (!isCurrent()) {
      return { status: 'stale' };
    }
    throw error;
  }
  if (signal.aborted) {
    throw signal.reason;
  }
  if (!isCurrent()) {
    return { status: 'stale' };
  }
  if (typeof reply !== 'object' || reply === null) {
    throw new TypeError('invalid group action revalidation');
  }
  if (
    reply.status === 'changed' ||
    reply.status === 'expired' ||
    reply.status === 'forbidden' ||
    reply.status === 'unavailable'
  ) {
    return { status: reply.status };
  }
  if (reply.status !== 'confirmed' || !groupActionReceiptMatches(snapshot, ids, reply)) {
    throw new TypeError('group action revalidation changed the confirmed snapshot or targets');
  }
  return { status: 'confirmed', snapshot, ids };
}
