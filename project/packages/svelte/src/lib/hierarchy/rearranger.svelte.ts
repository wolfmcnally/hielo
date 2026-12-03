// Rearranging a displayed hierarchy, for `ResourceTree` and the hierarchical `ResourceTable`
// alike: drag to move into a destination, optional drag to reorder among siblings, the built-in
// Move… (through `MoveDialog`), Move up and Move down, and their announcements. Every path
// resolves its resources by the same source rule and checks the same rules (`rearrange.ts`),
// with the current records, when it is offered and again when it is committed.
import { createMoveIndex } from '@wolfmcnally/hielo-core';
import type { Placement, ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';

import { createDrag } from '../drag/drag.svelte.js';
import type { DropTarget, Zone } from '../drag/drag.svelte.js';
import type { Formatters } from '../locale/format.js';
import type { HieloMessages } from '../locale/messages.js';
import type { MenuItem } from '../primitives/menu.js';
import type { CollectionRow, ResourceCollection } from '../state/collection.svelte.js';
import type { DisplayEntry } from './display.js';
import { destinationIds, moveRefusal, placementRefusal, sourceIds } from './rearrange.js';
import type { Rearrange } from './rearrange.js';

const EMPTY_DESTINATIONS: ReadonlySet<ResourceId> = new Set();

export interface RearrangerOptions<T> {
  readonly rearrange: () => Rearrange<T> | undefined;
  readonly collection: ResourceCollection<T>;
  /** The displayed entries, in display order, rendered or not. */
  readonly entries: () => readonly DisplayEntry<T>[];
  readonly label: (record: ResourceRecord<T>) => string;
  readonly announce: (text: string, assertive?: boolean) => void;
  /** The scrolling region the items live in. */
  readonly region: () => HTMLElement | undefined;
  /** The resource an element under the pointer belongs to. */
  readonly itemAt: (element: Element) => { id: ResourceId; element: HTMLElement } | undefined;
  /** Why the view cannot act on a resource now (disabled, stale, an action pending), if so. */
  readonly unavailable: (id: ResourceId) => string | undefined;
  /**
   * Focuses a resource once it is displayed (it may have moved), or, when it is not displayed,
   * the entry now at `formerIndex`, revealing it as the view's keyboard does.
   */
  readonly focus: (id: ResourceId, formerIndex: number) => void;
  /** Shows the Move dialog elsewhere; without it, `dialog` holds what to show. */
  readonly openMove?: ((ids: readonly ResourceId[]) => void) | undefined;
  /** The catalogue and formatters, read whenever text is made. */
  readonly messages: () => HieloMessages;
  readonly format: () => Formatters;
}

/** The built-in Move… item's menu id. */
export const MOVE = 'rearrange:move';
const UP = 'rearrange:up';
const DOWN = 'rearrange:down';

export function createRearranger<T>(options: RearrangerOptions<T>) {
  const { collection } = options;
  const records = () => collection.loadedRecords();
  const rules = () => options.rearrange();
  const t = () => options.messages().rearranging;
  const positionOf = (at: number, total: number) => ({
    positionText: options.format().number(at),
    totalText: options.format().number(total),
  });
  const nameOf = (id: ResourceId | null) => {
    if (id === null) {
      return t().topLevel;
    }
    const record = collection.record(id);
    return record === undefined ? id : options.label(record);
  };
  const parentOf = (id: ResourceId) => collection.record(id)?.parentId ?? null;
  // Indexed once per `entries` revision so per-row menu construction and drag checks avoid O(N) scans.
  const displayIndex = $derived.by(() => {
    const rows: { readonly id: ResourceId; readonly depth: number }[] = [];
    /* eslint-disable svelte/prefer-svelte-reactivity -- immutable snapshot indexes rebuilt per entries revision */
    const rowById = new Map<ResourceId, CollectionRow<T>>();
    const siblingsByParent = new Map<ResourceId | null, ResourceId[]>();
    const incompleteParents = new Set<ResourceId>();
    /* eslint-enable svelte/prefer-svelte-reactivity */
    for (const entry of options.entries()) {
      if (entry.kind === 'resource') {
        const id = entry.row.record.id;
        rows.push({ id, depth: entry.row.depth });
        rowById.set(id, entry.row);
        const parent = entry.row.record.parentId ?? null;
        let list = siblingsByParent.get(parent);
        if (list === undefined) {
          list = [];
          siblingsByParent.set(parent, list);
        }
        list.push(id);
      } else if (entry.kind !== 'empty') {
        incompleteParents.add(entry.parent.record.id);
      }
    }
    return { rows, rowById, siblingsByParent, incompleteParents };
  });
  const moveIndex = $derived(createMoveIndex(records()));
  const destinations = $derived.by(() => {
    const current = rules();
    return current === undefined
      ? EMPTY_DESTINATIONS
      : destinationIds(records(), current.isDestination);
  });
  // The displayed children of `parent`, in display order.
  const siblings = (parent: ResourceId | null): readonly ResourceId[] =>
    displayIndex.siblingsByParent.get(parent) ?? [];
  const describeIds = (ids: readonly ResourceId[]) =>
    ids.length === 1
      ? nameOf(ids[0]!)
      : t().items({ count: ids.length, countText: options.format().number(ids.length) });
  // The one source rule for every path: the acted-on item's selection, or the item alone.
  const sourcesOf = (id: ResourceId) =>
    sourceIds(id, collection.selection.selected, displayIndex.rows);
  // `check` replaces the view's own rule for a path that validates its sources differently.
  const unavailableAmong = (ids: readonly ResourceId[], check = options.unavailable) => {
    for (const id of ids) {
      const reason = check(id);
      if (reason !== undefined) {
        return ids.length === 1 ? reason : t().among({ name: nameOf(id), reason });
      }
    }
    return undefined;
  };

  // Whether every child of `parent` is loaded and shown: for the top level, one settled page
  // that is the whole result; for a parent, a settled listing with nothing more to load.
  function complete(parent: ResourceId | null): boolean {
    if (parent === null) {
      return (
        collection.status === 'loaded' &&
        !collection.stale &&
        !collection.canNextPage &&
        (collection.pageIndex ?? 1) === 1
      );
    }
    const row = displayIndex.rowById.get(parent);
    if (row === undefined || row.stale || !row.expanded) {
      return false;
    }
    return !displayIndex.incompleteParents.has(parent);
  }

  // Reorder is offered for one source resource at a time, where its siblings are all loaded
  // and shown in the application's order.
  function reorderRefusal(ids: readonly ResourceId[]): string | undefined {
    const query = collection.query;
    if (rules()?.reorder === undefined) {
      return t().unavailable;
    }
    if (ids.length !== 1) {
      return t().oneAtATime;
    }
    if ((query.sort?.length ?? 0) > 0 || query.filter !== undefined || (query.text ?? '') !== '') {
      return t().notWhileQueried;
    }
    return complete(parentOf(ids[0]!)) ? undefined : t().notAllShown;
  }

  // Where `id` lands for a drop beside `target`: among the same parent's children.
  function placementFor(id: ResourceId, target: DropTarget): Placement {
    const parent = parentOf(target.key);
    const order = siblings(parent).filter((sibling) => sibling !== id);
    const at = order.indexOf(target.key);
    return {
      parent,
      before: target.zone === 'before' ? target.key : (order[at + 1] ?? null),
    };
  }

  // The resources a pointer drag acts on, fixed when it starts.
  let moving: readonly ResourceId[] = [];

  function refusalFor(ids: readonly ResourceId[], target: DropTarget): string | undefined {
    const current = rules();
    if (current === undefined) {
      return t().unavailable;
    }
    const blocked = unavailableAmong(ids);
    if (blocked !== undefined) {
      return blocked;
    }
    if (target.zone === 'inside') {
      return moveRefusal(records(), ids, target.key, current, t(), destinations, moveIndex);
    }
    const id = ids[0]!;
    return (
      reorderRefusal(ids) ??
      placementRefusal(
        records(),
        id,
        placementFor(id, target),
        siblings(parentOf(id)),
        t(),
        moveIndex,
      )
    );
  }

  // Runs a consumer callback, announces how it settled once, and on success moves focus to
  // the moved resource (or the entry at its former place), unless focus has gone elsewhere
  // since the move was asked for.
  // The texts are made when announced, so a catalogue changed meanwhile is the one heard.
  function settle(
    run: () => void | Promise<void>,
    text: { pending: () => string; done: () => string; failed: (message: string) => string },
    focusId: ResourceId,
  ): Promise<void> | undefined {
    const formerIndex = options.entries().findIndex((entry) => entry.key === `r:${focusId}`);
    const focusAtStart = document.activeElement;
    const succeed = () => {
      options.announce(text.done());
      const now = document.activeElement;
      const region = options.region();
      const stillOurs =
        now === focusAtStart ||
        now === null ||
        now === document.body ||
        (region !== undefined && region.contains(now));
      if (stillOurs) {
        options.focus(focusId, Math.max(formerIndex, 0));
      }
    };
    const fail = (error: unknown) =>
      options.announce(
        text.failed(
          error instanceof Error && error.message !== ''
            ? error.message
            : options.messages().states.somethingWentWrong,
        ),
        true,
      );
    let result: void | Promise<void>;
    try {
      result = run();
    } catch (error) {
      fail(error);
      return undefined;
    }
    if (result instanceof Promise) {
      options.announce(text.pending());
      // The caller's handle settles either way; the outcome is announced here.
      return result.then(succeed, fail);
    }
    succeed();
    return undefined;
  }

  // A pending move's handle: it settles, never rejects, once the move is announced.
  function commitMove(
    ids: readonly ResourceId[],
    target: ResourceId | null,
    check?: (id: ResourceId) => string | undefined,
  ): Promise<void> | undefined {
    const current = rules();
    if (current === undefined || ids.length === 0) {
      return undefined;
    }
    const refused =
      unavailableAmong(ids, check) ??
      moveRefusal(records(), ids, target, current, t(), destinations, moveIndex);
    if (refused !== undefined) {
      options.announce(
        t().cantMoveInto({ what: describeIds(ids), target: nameOf(target), reason: refused }),
        true,
      );
      return undefined;
    }
    return settle(
      () => current.onMove(ids, target),
      {
        pending: () => t().movingInto({ what: describeIds(ids), target: nameOf(target) }),
        done: () => t().movedInto({ what: describeIds(ids), target: nameOf(target) }),
        failed: (message) => t().moveFailed({ what: describeIds(ids), message }),
      },
      ids[0]!,
    );
  }

  function commitPlacement(id: ResourceId, placement: Placement) {
    const reorder = rules()?.reorder;
    const refused =
      options.unavailable(id) ??
      reorderRefusal([id]) ??
      placementRefusal(records(), id, placement, siblings(placement.parent), t(), moveIndex);
    if (reorder === undefined || refused !== undefined) {
      options.announce(
        t().cantMove({ what: nameOf(id), reason: refused ?? t().unavailable }),
        true,
      );
      return;
    }
    const order = siblings(placement.parent).filter((sibling) => sibling !== id);
    const at = placement.before === null ? order.length : order.indexOf(placement.before);
    const where = () => positionOf(at + 1, order.length + 1);
    settle(
      () => reorder.onReorder(id, placement),
      {
        pending: () => t().movingTo({ what: nameOf(id), ...where() }),
        done: () => t().movedTo({ what: nameOf(id), ...where() }),
        failed: (message) => t().moveFailed({ what: nameOf(id), message }),
      },
      id,
    );
  }

  const drag = createDrag({
    region: options.region,
    itemAt: (element) => {
      const item = options.itemAt(element);
      return item === undefined ? undefined : { key: item.id, element: item.element };
    },
    canStart: (key) => (rules() === undefined ? t().unavailable : unavailableAmong(sourcesOf(key))),
    zones: (key) => {
      const zones: Zone[] = ['inside'];
      const id = moving[0];
      if (
        id !== undefined &&
        reorderRefusal(moving) === undefined &&
        parentOf(key) === parentOf(id)
      ) {
        zones.unshift('before');
        zones.push('after');
      }
      return zones;
    },
    refusal: (target) => refusalFor(moving, target),
    describe: (target) =>
      target.zone === 'inside'
        ? t().moveInto({ target: nameOf(target.key) })
        : target.zone === 'before'
          ? t().moveBefore({ target: nameOf(target.key) })
          : t().moveAfter({ target: nameOf(target.key) }),
    refused: (target, reason) =>
      target.zone === 'inside'
        ? t().cantDropInto({ target: nameOf(target.key), reason })
        : target.zone === 'before'
          ? t().cantDropBefore({ target: nameOf(target.key), reason })
          : t().cantDropAfter({ target: nameOf(target.key), reason }),
    messages: options.messages,
    label: (key) => describeIds(moving.length === 0 ? [key] : moving),
    announce: options.announce,
    onStart: (key) => {
      moving = sourcesOf(key);
    },
    onDrop: (_key, target) => {
      // The drop acts on the resolved source, never on the physical pickup item.
      const ids = moving;
      if (target.zone === 'inside') {
        commitMove(ids, target.key);
      } else {
        commitPlacement(ids[0]!, placementFor(ids[0]!, target));
      }
    },
    onEnd: () => {
      moving = [];
    },
  });

  // The Move dialog the built-in Move… opens.
  const dialog = $state<{ open: boolean; ids: readonly ResourceId[] }>({ open: false, ids: [] });

  function stepPlacement(id: ResourceId, step: -1 | 1): Placement | string {
    const parent = parentOf(id);
    const order = siblings(parent);
    const at = order.indexOf(id);
    if (step === -1) {
      return at <= 0 ? t().alreadyFirst : { parent, before: order[at - 1]! };
    }
    return at < 0 || at >= order.length - 1
      ? t().alreadyLast
      : { parent, before: order[at + 2] ?? null };
  }
  // Why Move up or Move down is refused for these sources.
  function stepRefusal(
    ids: readonly ResourceId[],
    step: -1 | 1,
    precheckedUnavailable?: string | undefined,
    hasPrechecked = false,
  ): string | undefined {
    const refused =
      (hasPrechecked ? precheckedUnavailable : unavailableAmong(ids)) ?? reorderRefusal(ids);
    if (refused !== undefined) {
      return refused;
    }
    const placement = stepPlacement(ids[0]!, step);
    return typeof placement === 'string' ? placement : undefined;
  }

  return {
    drag,
    dialog,
    /**
     * The built-in menu items for the resource the menu acts on. They move `sources`: by
     * default the source rule's (the item's selection, or the item alone).
     */
    menuItems(id: ResourceId | undefined, sources?: readonly ResourceId[]): MenuItem[] {
      const current = rules();
      if (current === undefined) {
        return [];
      }
      const ids = id === undefined ? [] : (sources ?? sourcesOf(id));
      const blocked = id === undefined ? t().chooseItem : unavailableAmong(ids);
      const items: MenuItem[] = [
        {
          id: MOVE,
          text: t().move,
          ...(blocked === undefined ? {} : { disabled: true, disabledReason: blocked }),
        },
      ];
      if (current.reorder !== undefined) {
        for (const [menuId, text, step] of [
          [UP, t().moveUp, -1],
          [DOWN, t().moveDown, 1],
        ] as const) {
          const refused = id === undefined ? t().chooseItem : stepRefusal(ids, step, blocked, true);
          items.push({
            id: menuId,
            text,
            ...(refused === undefined ? {} : { disabled: true, disabledReason: refused }),
          });
        }
      }
      return items;
    },
    /**
     * Runs a built-in menu item on `sources` (as `menuItems`), judged by `check` when given;
     * `false` when the id is not one.
     */
    run(
      menuId: string,
      id: ResourceId,
      sources?: readonly ResourceId[],
      check?: (id: ResourceId) => string | undefined,
    ): boolean {
      if (menuId !== MOVE && menuId !== UP && menuId !== DOWN) {
        return false;
      }
      const ids = sources ?? sourcesOf(id);
      if (menuId === MOVE) {
        const blocked = unavailableAmong(ids, check);
        if (blocked !== undefined) {
          options.announce(t().cantMove({ what: describeIds(ids), reason: blocked }), true);
        } else if (options.openMove === undefined) {
          dialog.ids = ids;
          dialog.open = true;
        } else {
          options.openMove(ids);
        }
        return true;
      }
      const step = menuId === UP ? -1 : 1;
      const refused = stepRefusal(ids, step);
      const source = ids[0]!;
      const placement = refused === undefined ? stepPlacement(source, step) : refused;
      if (typeof placement === 'string') {
        options.announce(t().cantMove({ what: nameOf(source), reason: placement }), true);
      } else {
        commitPlacement(source, placement);
      }
      return true;
    },
    /** The dialog's choice; a pending move returns a handle that settles once it is announced. */
    move(
      ids: readonly ResourceId[],
      target: ResourceId | null,
      check?: (id: ResourceId) => string | undefined,
    ): Promise<void> | undefined {
      dialog.open = false;
      return commitMove(ids, target, check);
    },
  };
}

export type Rearranger<T> = ReturnType<typeof createRearranger<T>>;
