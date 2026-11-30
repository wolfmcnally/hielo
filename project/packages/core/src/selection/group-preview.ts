import type { ResourceId } from '../model/resource.js';
import type {
  AbortSignalLike,
  GroupSelectionPreview,
  GroupSelectionPreviewRequest,
  ResourceSource,
} from '../model/source.js';
import { cloneQuery } from '../remote/clone.js';

export function checkedPreview(
  reply: GroupSelectionPreview,
  limit: number,
  excluded: ReadonlySet<ResourceId>,
  snapshot: string | undefined,
): GroupSelectionPreview {
  if (typeof reply !== 'object' || reply === null) {
    throw new TypeError('invalid group selection preview');
  }
  if (reply.status === 'unavailable' || reply.status === 'expired') {
    return { status: reply.status };
  }
  if (
    reply.status !== 'available' ||
    typeof reply.snapshot !== 'string' ||
    typeof reply.exhaustive !== 'boolean' ||
    !Array.isArray(reply.ids)
  ) {
    throw new TypeError('invalid group selection preview');
  }
  if (snapshot !== undefined && reply.snapshot !== snapshot) {
    throw new TypeError('group selection preview changed the snapshot');
  }
  if (reply.ids.length > limit) {
    throw new RangeError('group selection preview exceeded the requested limit');
  }
  const ids = new Set<ResourceId>();
  for (const id of reply.ids) {
    if (typeof id !== 'string' || ids.has(id) || excluded.has(id)) {
      throw new TypeError('group selection preview returned an invalid, duplicate or excluded ID');
    }
    ids.add(id);
  }
  if (
    reply.exactCount !== undefined &&
    (!Number.isSafeInteger(reply.exactCount) ||
      reply.exactCount < ids.size ||
      (reply.exhaustive && reply.exactCount !== ids.size))
  ) {
    throw new RangeError('group selection preview returned an invalid exact count');
  }
  const exactCount = reply.exhaustive ? ids.size : reply.exactCount;
  return {
    status: 'available',
    snapshot: reply.snapshot,
    ids: [...ids],
    exhaustive: reply.exhaustive,
    ...(exactCount === undefined ? {} : { exactCount }),
  };
}

export function cloneGroupScope({
  text,
  filter,
}: GroupSelectionPreviewRequest['scope']): GroupSelectionPreviewRequest['scope'] {
  return cloneQuery({
    ...(text === undefined ? {} : { text }),
    ...(filter === undefined ? {} : { filter }),
  });
}

/** Calls one provider operation; the caller owns the current accepted scope and request lifetime. */
export async function previewGroupSelection(
  source: Pick<ResourceSource<unknown>, 'previewGroupSelection'>,
  request: GroupSelectionPreviewRequest,
  signal: AbortSignalLike,
): Promise<GroupSelectionPreview> {
  if (signal.aborted) {
    throw signal.reason;
  }
  if (source.previewGroupSelection === undefined) {
    return { status: 'unavailable' };
  }
  const { groupKey, snapshot, limit, excludedIds } = request;
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError('group selection preview limit must be a positive safe integer');
  }
  const excluded = new Set(excludedIds);
  const scope = cloneGroupScope(request.scope);
  let reply: GroupSelectionPreview;
  try {
    reply = await source.previewGroupSelection(
      {
        groupKey,
        scope,
        excludedIds: [...excluded],
        limit,
        ...(snapshot === undefined ? {} : { snapshot }),
      },
      signal,
    );
  } catch (error) {
    throw signal.aborted ? signal.reason : error;
  }
  if (signal.aborted) {
    throw signal.reason;
  }
  return checkedPreview(reply, limit, excluded, snapshot);
}
