// Remote group selection, preview, confirmation, and execution state machine for
// `createResourceCollection`. Internal.
import {
  cloneQuery,
  executeGroupAction,
  filterEquals,
  previewGroupSelection,
  type AbortHandle,
  type CollectionQuery,
  type GroupSelectionPreview,
  type GroupSelectionPreviewRequest,
  type ResourceId,
  type ResourceSource,
} from '@wolfmcnally/hielo-core';
import { untrack } from 'svelte';

import type {
  RemoteGroupAction,
  RemoteGroupPreview,
  RemoteGroupSelection,
} from './collection.svelte.js';

export interface StateHolder<V> {
  readonly controlled: boolean;
  get(): V;
  set(next: V): void;
}

export interface RemoteGroupSelectionOptions<T> {
  readonly holder: StateHolder<RemoteGroupSelection | undefined>;
  readonly source: ResourceSource<T> | undefined;
  readonly enabled: boolean;
  readonly executionEnabled: boolean;
  readonly effective: () => CollectionQuery;
  readonly queryError: () => unknown;
  readonly isConnected: () => boolean;
  readonly createAbortHandle: () => AbortHandle;
  readonly onChange: ((next: RemoteGroupSelection | undefined) => void) | undefined;
}

export interface RemoteGroupController {
  readonly selection: RemoteGroupSelection | undefined;
  readonly preview: RemoteGroupPreview | undefined;
  readonly canRequestAction: boolean;
  readonly action: RemoteGroupAction | undefined;
  sync(): void;
  retirePreview(): void;
  retireForQuery(next: CollectionQuery): RemoteGroupSelection | undefined;
  publishClear(intent: RemoteGroupSelection, scope: CollectionQuery): void;
  clearOnSelectionReset(): {
    readonly intent: RemoteGroupSelection | undefined;
    readonly scope: CollectionQuery;
  };
  selectWholeGroup(groupKey: string): void;
  excludeGroupMember(id: ResourceId): void;
  clearGroupSelection(): void;
  previewSelectedGroup(limit: number): Promise<void>;
  requestGroupAction(actionKey: string): void;
  cancelGroupAction(): void;
  confirmGroupAction(): Promise<void>;
}

function sameGroupScope(a: RemoteGroupSelection['scope'], b: CollectionQuery): boolean {
  return (a.text ?? '') === (b.text ?? '') && filterEquals(a.filter, b.filter);
}

function notify<V>(callback: ((value: V) => void) | undefined, value: V): void {
  untrack(() => callback?.(value));
}

export function createRemoteGroupSelection<T>(
  options: RemoteGroupSelectionOptions<T>,
): RemoteGroupController {
  const { holder: group, source, enabled, executionEnabled, createAbortHandle } = options;

  // A controlled owner can decline a filter retirement proposal. Never revive that intent.
  const retiredGroups = new WeakSet<RemoteGroupSelection>();
  const acceptedGroup = $derived.by(() => {
    const intent = group.get();
    return enabled &&
      options.queryError() === undefined &&
      intent !== undefined &&
      !retiredGroups.has(intent) &&
      sameGroupScope(intent.scope, options.effective())
      ? intent
      : undefined;
  });

  let previewIntent = $state.raw<RemoteGroupSelection | undefined>(undefined);
  let remotePreview = $state.raw<RemoteGroupPreview | undefined>(undefined);
  let groupSnapshot: string | undefined;
  let previewRequest: AbortHandle | undefined;
  let previewProof = $state.raw<{
    readonly intent: RemoteGroupSelection;
    readonly request: GroupSelectionPreviewRequest;
    readonly preview: Extract<GroupSelectionPreview, { status: 'available' }>;
  }>();
  let action = $state.raw<RemoteGroupAction | undefined>(undefined);
  let actionIntent: RemoteGroupSelection | undefined;
  let actionHandle: AbortHandle | undefined;

  const canRequestAction = $derived(
    executionEnabled &&
      previewProof !== undefined &&
      previewProof.intent === acceptedGroup &&
      (action === undefined ||
        (action.status === 'result' && action.result.status !== 'outcome-unknown')),
  );

  function retireAction(): void {
    const handle = actionHandle;
    actionHandle = undefined;
    actionIntent = undefined;
    if (action?.status === 'confirmation') {
      action = undefined;
    } else if (action?.status === 'pending') {
      action = {
        status: 'result',
        actionKey: action.actionKey,
        groupKey: action.groupKey,
        result: { status: 'outcome-unknown', reason: 'retired' },
      };
    }
    handle?.abort();
  }

  function retirePreview(): void {
    const request = previewRequest;
    previewRequest = undefined;
    remotePreview = undefined;
    previewProof = undefined;
    retireAction();
    request?.abort();
  }

  function syncTo(intent: RemoteGroupSelection | undefined): void {
    if (intent === previewIntent) {
      return;
    }
    if (
      intent === undefined ||
      previewIntent === undefined ||
      intent.groupKey !== previewIntent.groupKey ||
      !sameGroupScope(intent.scope, previewIntent.scope)
    ) {
      groupSnapshot = undefined;
    }
    previewIntent = intent;
    retirePreview();
  }

  function proposeGroup(intent: RemoteGroupSelection | undefined): void {
    group.set(intent);
    syncTo(acceptedGroup);
    notify(options.onChange, intent);
    syncTo(acceptedGroup);
  }

  function publishClear(intent: RemoteGroupSelection, scope: CollectionQuery): void {
    const current = group.get();
    if (
      (current === undefined || current === intent) &&
      sameGroupScope(scope, options.effective())
    ) {
      notify(options.onChange, undefined);
      syncTo(acceptedGroup);
    }
  }

  function retireForQuery(next: CollectionQuery): RemoteGroupSelection | undefined {
    const intent = group.get();
    const shouldRetire =
      enabled &&
      intent !== undefined &&
      !retiredGroups.has(intent) &&
      !sameGroupScope(intent.scope, next);
    if (shouldRetire) {
      if (group.controlled) {
        retiredGroups.add(intent);
      }
      group.set(undefined);
    }
    syncTo(acceptedGroup);
    return shouldRetire ? intent : undefined;
  }

  async function previewSelectedGroup(limit: number): Promise<void> {
    const intent = acceptedGroup;
    if (
      source === undefined ||
      intent === undefined ||
      !options.isConnected() ||
      actionHandle !== undefined
    ) {
      return;
    }
    syncTo(intent);
    retirePreview();
    const request = createAbortHandle();
    previewRequest = request;
    remotePreview = { status: 'pending' };

    const asked: GroupSelectionPreviewRequest = {
      groupKey: intent.groupKey,
      scope: cloneQuery(intent.scope),
      excludedIds: [...intent.excludedIds],
      limit,
      ...(groupSnapshot === undefined ? {} : { snapshot: groupSnapshot }),
    };
    try {
      const result = await previewGroupSelection(source, asked, request.signal);
      if (previewRequest === request && intent === acceptedGroup) {
        if (result.status === 'available') {
          groupSnapshot = result.snapshot;
          if (result.exhaustive && result.ids.length > 0) {
            previewProof = { intent, request: asked, preview: { ...result, ids: [...result.ids] } };
          }
        }
        remotePreview = result;
      }
    } catch (error) {
      if (previewRequest === request && intent === acceptedGroup) {
        remotePreview = { status: 'error', error };
      }
    } finally {
      if (previewRequest === request) {
        previewRequest = undefined;
      }
    }
  }

  function requestGroupAction(actionKey: string): void {
    untrack(() => {
      const proof = previewProof;
      if (
        !canRequestAction ||
        !options.isConnected() ||
        actionKey.trim() === '' ||
        proof === undefined
      ) {
        return;
      }
      actionIntent = proof.intent;
      action = {
        status: 'confirmation',
        actionKey,
        groupKey: proof.intent.groupKey,
        ids: [...proof.preview.ids],
      };
    });
  }

  function cancelGroupAction(): void {
    untrack(() => {
      if (action?.status === 'confirmation') {
        retireAction();
      }
    });
  }

  async function confirmGroupAction(): Promise<void> {
    await untrack(async () => {
      const plan = action;
      const proof = previewProof;
      if (
        source === undefined ||
        plan?.status !== 'confirmation' ||
        proof === undefined ||
        actionIntent !== proof.intent ||
        proof.intent !== acceptedGroup ||
        !options.isConnected()
      ) {
        return;
      }
      const handle = createAbortHandle();
      actionHandle = handle;
      action = { ...plan, status: 'pending' };
      const result = await executeGroupAction(
        source,
        {
          actionKey: plan.actionKey,
          accepted: { ...proof.intent, snapshot: proof.preview.snapshot },
          confirmation: {
            actionKey: plan.actionKey,
            request: proof.request,
            preview: proof.preview,
          },
          isCurrent: () => actionHandle === handle && proof.intent === acceptedGroup,
        },
        handle.signal,
      );
      if (actionHandle === handle) {
        actionHandle = undefined;
        actionIntent = undefined;
        previewProof = undefined;
        remotePreview = undefined;
        action = { status: 'result', actionKey: plan.actionKey, groupKey: plan.groupKey, result };
      }
    });
  }

  return {
    get selection() {
      return acceptedGroup;
    },
    get preview() {
      return acceptedGroup === previewIntent ? remotePreview : undefined;
    },
    get canRequestAction() {
      return canRequestAction;
    },
    get action() {
      if (action?.status === 'confirmation' && actionIntent !== acceptedGroup) {
        return undefined;
      }
      return action;
    },
    sync() {
      syncTo(acceptedGroup);
    },
    retirePreview,
    retireForQuery,
    publishClear,
    clearOnSelectionReset() {
      const intent = acceptedGroup;
      const scope = options.effective();
      if (intent !== undefined) {
        group.set(undefined);
        syncTo(acceptedGroup);
      }
      return { intent, scope };
    },
    selectWholeGroup(groupKey) {
      untrack(() => {
        if (
          !enabled ||
          options.queryError() !== undefined ||
          acceptedGroup?.groupKey === groupKey
        ) {
          return;
        }
        const { text, filter } = options.effective();
        proposeGroup({
          groupKey,
          scope: {
            ...(text === undefined ? {} : { text }),
            ...(filter === undefined ? {} : { filter }),
          },
          excludedIds: [],
        });
      });
    },
    excludeGroupMember(id) {
      untrack(() => {
        const intent = acceptedGroup;
        if (intent !== undefined && !intent.excludedIds.includes(id)) {
          proposeGroup({ ...intent, excludedIds: [...intent.excludedIds, id] });
        }
      });
    },
    clearGroupSelection() {
      untrack(() => {
        if (acceptedGroup !== undefined) {
          proposeGroup(undefined);
        }
      });
    },
    previewSelectedGroup,
    requestGroupAction,
    cancelGroupAction,
    confirmGroupAction,
  };
}
