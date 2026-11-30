import type { CollectionQuery, PageKind } from './query.js';
import type { ResourceId, ResourceRecord } from './resource.js';

/**
 * The part of an `AbortSignal` a source needs. Declared here so `@wolfmcnally/hielo-core` needs no DOM or
 * host type definitions; a native `AbortSignal` satisfies it.
 */
export interface AbortSignalLike {
  readonly aborted: boolean;
  readonly reason: unknown;
  addEventListener(type: 'abort', listener: () => void): void;
  removeEventListener(type: 'abort', listener: () => void): void;
}

/** One page of results. Counts are omitted when the source cannot know them. */
export interface CollectionPage<T> {
  readonly items: readonly ResourceRecord<T>[];
  readonly nextCursor?: string;
  readonly totalCount?: number;
  /** Matching resources, excluding rows shown only as context. */
  readonly matchingCount?: number;
}

/**
 * What a source performs authoritatively. The engine and UI offer only what is declared and
 * never fabricate a count or a global order the source cannot supply.
 */
export interface SourceCapabilities {
  readonly textSearch: boolean;
  readonly filtering: boolean;
  readonly sorting: boolean;
  readonly paging: readonly PageKind[];
  readonly totalCount: boolean;
  readonly matchingCount: boolean;
  /**
   * The source can resolve a selection of every matching resource. Omitted means it cannot.
   * Nothing resolves that selection yet, so `selectAllScope: 'allMatching'` is refused.
   */
  readonly selectAllMatching?: boolean;
}

/** Opaque, stable classification key unique within a grouped source. */
export type ResourceGroupKey = string;

export interface ResourceGroup {
  readonly key: ResourceGroupKey;
  readonly label: string;
  /** False for a known empty group. Omission means children can be requested. */
  readonly hasChildren?: boolean;
}

/** A root page counts groups, independently of the number of their matching resources. */
export interface ResourceGroupPage {
  readonly groups: readonly ResourceGroup[];
  readonly nextCursor?: string;
  /** Total matching top-level groups, when known by the provider. */
  readonly matchingGroupCount?: number;
  /** Opaque listing snapshot bound to this accepted root page and query. */
  readonly snapshot: string;
}

export type ResourceGroupItem<T> =
  | { readonly kind: 'group'; readonly group: ResourceGroup }
  | { readonly kind: 'resource'; readonly record: ResourceRecord<T> };

export interface ResourceGroupChildrenRequest {
  readonly groupKey: ResourceGroupKey;
  /** Continue the root listing snapshot; separate from a selection preview snapshot. */
  readonly snapshot: string;
  /** Continue this group's child listing. Omit to start at the first child page. */
  readonly cursor?: string;
}

export interface ResourceGroupChildrenPage<T> {
  readonly items: readonly ResourceGroupItem<T>[];
  readonly nextCursor?: string;
}

export type ResourceGroupChildrenResult<T> =
  | ({ readonly status: 'available' } & ResourceGroupChildrenPage<T>)
  | { readonly status: 'expired' };

/** An optional, provider-authored grouped presentation of the same collection. */
export interface GroupedResourceSource<T> {
  /** Apply the query to the grouped collection, then page its top-level groups. Page size counts groups. */
  loadGroupPage(query: CollectionQuery, signal: AbortSignalLike): Promise<ResourceGroupPage>;
  /**
   * List direct members in provider order, or report an expired snapshot. Each resource belongs
   * to one group path within the listing snapshot.
   */
  loadGroupChildren(
    request: ResourceGroupChildrenRequest,
    signal: AbortSignalLike,
  ): Promise<ResourceGroupChildrenResult<T>>;
}

/** A bounded, read-only request for the authorized targets of one classified group. */
export interface GroupSelectionPreviewRequest {
  /** A stable classification key, separate from a resource ID. */
  readonly groupKey: ResourceGroupKey;
  /** Captured free text and filter. Display order and page position do not define membership. */
  readonly scope: Pick<CollectionQuery, 'text' | 'filter'>;
  readonly excludedIds: readonly ResourceId[];
  /** A positive safe integer bounding the number of IDs returned. A provider may return fewer. */
  readonly limit: number;
  /** Continue the same provider snapshot. Omission explicitly requests a new snapshot. */
  readonly snapshot?: string;
}

export type GroupSelectionPreview =
  | {
      readonly status: 'available';
      readonly snapshot: string;
      readonly ids: readonly ResourceId[];
      /** Whether these IDs cover every authorized, eligible member in the requested scope. */
      readonly exhaustive: boolean;
      /** Exact eligible member count after exclusions, when the provider can attest it. */
      readonly exactCount?: number;
    }
  | { readonly status: 'unavailable' | 'expired' };

/** Scope and exact targets to revalidate against one confirmed, exhaustive group preview. */
export interface GroupActionRevalidationRequest extends Pick<
  GroupSelectionPreviewRequest,
  'groupKey' | 'scope' | 'excludedIds'
> {
  readonly actionKey: string;
  readonly snapshot: string;
  readonly confirmedIds: readonly ResourceId[];
}

export type GroupActionRevalidation =
  | {
      readonly status: 'confirmed';
      readonly snapshot: string;
      readonly ids: readonly ResourceId[];
    }
  | { readonly status: 'changed' | 'expired' | 'forbidden' | 'unavailable' };

export type GroupActionExecution =
  | {
      readonly status: 'applied';
      readonly snapshot: string;
      readonly ids: readonly ResourceId[];
    }
  | Exclude<GroupActionRevalidation, { readonly status: 'confirmed' }>;

/**
 * A provider of resources. Implementing `loadChildren` declares that children can be loaded
 * lazily; every load honours its signal.
 */
export interface ResourceSource<T> {
  readonly capabilities: SourceCapabilities;
  /** Group paging is opt-in and uses the source's declared query capabilities. */
  readonly grouped?: GroupedResourceSource<T>;
  loadRoots(query: CollectionQuery, signal: AbortSignalLike): Promise<CollectionPage<T>>;
  /**
   * Presence declares whole-group preview support. Bind snapshots to the collection, caller,
   * classification and filter, and recheck authorization on every read. Report expiry rather
   * than recapturing membership when a requested snapshot no longer applies.
   */
  previewGroupSelection?(
    request: GroupSelectionPreviewRequest,
    signal: AbortSignalLike,
  ): Promise<GroupSelectionPreview>;
  /**
   * Rechecks action permission and the entire group target set against a confirmed snapshot.
   * Return changed for different membership, even when the count stays the same. This read
   * neither executes an action nor grants authority to execute one later. It is for an
   * application that calls `revalidateGroupAction` itself, for example before its own review
   * step. Hielo's controller and `ResourceTable` never call it: they confirm from the preview
   * and rely on `executeGroupAction` to recheck atomically.
   */
  revalidateGroupAction?(
    request: GroupActionRevalidationRequest,
    signal: AbortSignalLike,
  ): Promise<GroupActionRevalidation>;
  /**
   * Atomically recheck action permission, snapshot, filter, exclusions and exact membership
   * before applying the action to that same set. A refusal guarantees no effects. An abort
   * after dispatch cannot establish whether execution occurred.
   */
  executeGroupAction?(
    request: GroupActionRevalidationRequest,
    signal: AbortSignalLike,
  ): Promise<GroupActionExecution>;
  loadChildren?(
    parentId: ResourceId,
    query: CollectionQuery,
    signal: AbortSignalLike,
  ): Promise<CollectionPage<T>>;
}
