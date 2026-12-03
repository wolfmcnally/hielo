<!--
  The body of `ResourceTree` (which adds the built-in Move dialog, whose own picker is this
  body): a dedicated tree over a collection controller (brief section 11, ADR-006): the WAI-ARIA tree
  view pattern with levels, positions and expanded states, focus distinct from selection,
  arrow, Home, End and typeahead navigation, lazy children with loading, failure and "show
  more" items, per-item actions, inline rename and announcements. It shares the controller
  contract with `ResourceTable`, so one consumer-owned controller can drive both.
-->
<script lang="ts" module>
  import type {
    CollectionQuery,
    FilterAccess,
    HierarchyPosition,
    ResourceId,
    ResourceRecord,
    ResourceSource,
    SelectionPolicy,
    SelectionState,
    SortColumn,
  } from '@wolfmcnally/hielo-core';
  import type { Snippet } from 'svelte';

  import type { ActionHandler, ResourceAction } from '../actions/actions.svelte.js';
  import type { Rearrange } from '../hierarchy/rearrange.js';
  import type { Virtualization } from '../virtual/row-window.svelte.js';
  import type {
    CollectionRow,
    ExpandAllResult,
    Owned,
    ResourceCollection,
  } from '../state/collection.svelte.js';

  /** Inline rename of an item. `submit` owns persistence and updates the canonical record. */
  export interface TreeRename<T> {
    /** A message when the entered name is invalid, `undefined` when it is acceptable. */
    readonly validate?: (value: string, record: ResourceRecord<T>) => string | undefined;
    /** Saves the name; reject with an `Error` whose message is shown to the user. */
    readonly submit: (record: ResourceRecord<T>, value: string) => Promise<void>;
  }

  /**
   * Inline create of a child, started with `startCreate`. `submit` runs the application's
   * command and resolves with the new resource's id once its record is published (a local
   * record, or a refresh of the remote listing); the application owns the id and any Undo.
   */
  export interface TreeCreate {
    /** A message when the entered name is invalid, `undefined` when it is acceptable. */
    readonly validate?: (value: string, parent: ResourceId | null) => string | undefined;
    /** Creates the resource under `parent` (`null`: the root); reject with an `Error` whose message is shown. */
    readonly submit: (parent: ResourceId | null, value: string) => Promise<ResourceId>;
  }

  interface CommonProps<T> {
    /** The tree's accessible name. */
    label: string;
    /** An item's name: its visible label, its accessible name and what typeahead matches. */
    itemLabel: (record: ResourceRecord<T>) => string;
    /** Draws guides connecting visible child items to their parents. Off by default. */
    branchConnectors?: boolean | undefined;
    /** Decorative content for the existing disclosure button, called with its expanded state. */
    disclosureGlyph?: Snippet<[expanded: boolean]> | undefined;
    /** Content before the name, such as an icon; keep it decorative (`aria-hidden`). */
    icon?: Snippet<[CollectionRow<T>]> | undefined;
    /** Content after the name, such as badges or secondary text; it is read after the name. */
    detail?: Snippet<[CollectionRow<T>]> | undefined;
    /** Inline controls entered with Shift+F2 on an available item. */
    controls?: Snippet<[CollectionRow<T>]> | undefined;
    /**
     * Why a disabled item cannot be selected, renamed, activated, rearranged or acted on. The
     * reason is its description; it stays reachable and expandable, and is not marked
     * `aria-disabled`, which would disable its descendants as well. A tree that creates its
     * controller disables each item with a reason; a supplied `collection` decides through its
     * own `isDisabled`, and this only explains the items it disables.
     */
    itemDisabledReason?: ((record: ResourceRecord<T>) => string | undefined) | undefined;
    /** Enter on an item, or a mouse or pen double-click. Touch users can use an explicit action. */
    onActivate?: ((record: ResourceRecord<T>) => void) | undefined;
    /**
     * Actions. The item menu acts on its own item alone (`'row'` and `'both'`); in multiple
     * selection a selection menu acts on every selected item (`'both'` and `'bulk'`).
     */
    actions?: readonly ResourceAction<T>[] | undefined;
    onAction?: ActionHandler<T> | undefined;
    rename?: TreeRename<T> | undefined;
    /** Inline create: `startCreate` shows a name field for a new child in place. */
    create?: TreeCreate | undefined;
    empty?: Snippet | undefined;
    error?: Snippet<[unknown, () => void]> | undefined;
    /**
     * Renders only the items in and near view inside a scrolling region of the given height;
     * keyboard, typeahead and focus still reach every displayed item.
     */
    virtualization?: Virtualization | undefined;
    /**
     * Rearranging: drag items into a destination (and among their siblings with `reorder`),
     * with a built-in Move… (and Move up and Move down) in each item's actions.
     */
    rearrange?: Rearrange<T> | undefined;
  }

  interface ControllerOptions {
    selection?: Partial<SelectionPolicy> | undefined;
    query?: Owned<CollectionQuery> | undefined;
    selected?: Owned<SelectionState> | undefined;
    expanded?: Owned<ReadonlySet<ResourceId>> | undefined;
    onQueryChange?: ((query: CollectionQuery) => void) | undefined;
    onSelectionChange?: ((selection: SelectionState) => void) | undefined;
    onExpansionChange?: ((expanded: ReadonlySet<ResourceId>) => void) | undefined;
  }

  type SelectionOptions = 'selection' | 'selected' | 'onSelectionChange';

  /** Application-owned checked leaf IDs for a fully supplied local hierarchy. */
  interface TreeChecks {
    /** The current checked leaves. Disabled leaves, branches and unknown IDs are ignored. */
    checked: ReadonlySet<ResourceId>;
    /** Receives the complete proposed set of enabled checked leaves after a toggle. */
    onChange: (checked: ReadonlySet<ResourceId>) => void;
  }

  /** The built-in Move… asks the wrapper to show the Move dialog for these resources. */
  export interface MoveRequest<T> {
    readonly ids: readonly ResourceId[];
    /** The current hierarchy evidence, read while the dialog is open. */
    readonly records: () => readonly ResourceRecord<T>[];
    readonly commit: (ids: readonly ResourceId[], target: ResourceId | null) => void;
    readonly returnFocus: () => HTMLElement | undefined;
  }

  export type ResourceTreeProps<T> = CommonProps<T> &
    (
      | ({
          collection: ResourceCollection<T>;
          checkable?: undefined;
          records?: undefined;
          source?: undefined;
          access?: undefined;
          sortColumns?: undefined;
        } & { [K in keyof ControllerOptions]?: undefined })
      | ({
          records: readonly ResourceRecord<T>[];
          /** How search and filters read a record's value. */
          access: FilterAccess<T>;
          sortColumns?: Readonly<Record<string, SortColumn<T>>> | undefined;
          collection?: undefined;
          source?: undefined;
        } & Omit<ControllerOptions, SelectionOptions> &
          (
            | ({ checkable?: undefined } & Pick<ControllerOptions, SelectionOptions>)
            | ({ checkable: TreeChecks } & { [K in SelectionOptions]?: undefined })
          ))
      | ({
          source: ResourceSource<T>;
          checkable?: undefined;
          collection?: undefined;
          records?: undefined;
          access?: undefined;
          sortColumns?: undefined;
        } & ControllerOptions)
    );
</script>

<script lang="ts" generics="T">
  import { queriesEqual } from '@wolfmcnally/hielo-core';
  import { flushSync, tick, untrack } from 'svelte';

  import '../layout/space-between.css';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { moveFocus, trackKeyboardInput } from '../a11y/focus.js';
  import { spaceBetweenClass } from '../layout/classes.js';
  import { declarationValue } from '../layout/css-value.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import {
    disabledReason as explainDisabled,
    disabledRefusal,
    toggleSelection,
  } from '../views/selection.js';
  import { emptyStateOf, errorText, refreshText, retryable } from '../views/state-views.js';
  import CollectionEmptyState from '../views/CollectionEmptyState.svelte';
  import { createActionRunner, eligibility } from '../actions/actions.svelte.js';
  import type { ActionEvent } from '../actions/actions.svelte.js';
  import { createChildNotices, displayEntries, rootPositions } from '../hierarchy/display.js';
  import { MOVE, createRearranger } from '../hierarchy/rearranger.svelte.js';
  import { selectionSources } from '../hierarchy/rearrange.js';
  import type { DisplayEntry } from '../hierarchy/display.js';
  import ExpandToggle from '../hierarchy/ExpandToggle.svelte';
  import Button from '../primitives/Button.svelte';
  import { afterContextPress } from '../primitives/context-press.js';
  import ErrorState from '../primitives/ErrorState.svelte';
  import Icon from '../primitives/Icon.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import Menu from '../primitives/Menu.svelte';
  import Skeleton from '../primitives/Skeleton.svelte';
  import type { MenuItem } from '../primitives/menu.js';
  import Spinner from '../primitives/Spinner.svelte';
  import StatusIndicator from '../primitives/StatusIndicator.svelte';
  import { createResourceCollection } from '../state/collection.svelte.js';
  import { createRowWindow } from '../virtual/row-window.svelte.js';
  import { indexTreeChecks, treeChecks } from './tree-checks.js';
  import { createTreeNavigation } from './tree-navigation.js';
  import type { TreeModel } from './tree-navigation.js';
  import '../primitives/visually-hidden.css';

  let props: ResourceTreeProps<T> & {
    onMoveRequest?: ((request: MoveRequest<T>) => void) | undefined;
  } = $props();
  const id = $props.id();
  // Toolbar, alert and footer rows: a centred, gap-spaced row from the layout classes.
  const rowClass = spaceBetweenClass({ direction: 'horizontal', size: 3, align: 'center' });
  const locale = useHieloLocale();
  const t = $derived(locale.messages);
  // An application's text as given; a library fallback worded in the current catalogue.
  const wording = (text: string | (() => string)) => (typeof text === 'function' ? text() : text);
  const count = (value: number) => ({ count: value, countText: locale.format.number(value) });
  const announcer = createAnnouncer();
  $effect(() => () => announcer.dispose());

  // The controller: the consumer's, or one created once from records or a source.
  const records = $derived(props.records ?? []);
  // The tree's own reason for a record. A controller the tree creates disables an item that
  // has one; a supplied controller decides for itself, and the reason then only explains.
  const ownReason = (rowId: ResourceId): string | undefined => {
    const record = collection.record(rowId);
    return record === undefined ? undefined : props.itemDisabledReason?.(record);
  };
  const disabledReason = (rowId: ResourceId) =>
    explainDisabled(collection, rowId, props.itemDisabledReason);
  const collection: ResourceCollection<T> = untrack(() => {
    if (props.collection !== undefined) {
      return props.collection;
    }
    const common = {
      ...(props.selection === undefined ? {} : { selection: props.selection }),
      ...(props.query === undefined ? {} : { query: props.query }),
      ...(props.selected === undefined ? {} : { selected: props.selected }),
      ...(props.expanded === undefined ? {} : { expanded: props.expanded }),
      ...(props.onQueryChange === undefined ? {} : { onQueryChange: props.onQueryChange }),
      ...(props.onSelectionChange === undefined
        ? {}
        : { onSelectionChange: props.onSelectionChange }),
      ...(props.onExpansionChange === undefined
        ? {}
        : { onExpansionChange: props.onExpansionChange }),
      ...(props.itemDisabledReason === undefined
        ? {}
        : { isDisabled: (rowId: ResourceId) => ownReason(rowId) !== undefined }),
    };
    if (props.source !== undefined) {
      return createResourceCollection<T>({ ...common, source: props.source });
    }
    const access = props.access!;
    const columns = props.sortColumns ?? {};
    return createResourceCollection<T>({
      ...common,
      local: { records: () => records, access, columns },
    });
  });
  // A grouped collection's rows are the members of its open groups, and only the table renders
  // and opens groups: a tree over one would stay empty without saying why.
  if (collection.grouped !== undefined) {
    throw new TypeError('ResourceTree cannot show a grouped collection; use ResourceTable.');
  }
  $effect(() => collection.connect());

  const checkable = $derived(props.checkable);
  const checking = $derived(checkable !== undefined);
  const checkIndex = $derived(
    checking
      ? indexTreeChecks(records, (record) => props.itemDisabledReason?.(record) === undefined)
      : undefined,
  );
  const checks = $derived(
    checkable === undefined || checkIndex === undefined
      ? undefined
      : treeChecks(checkIndex, checkable.checked),
  );
  const mode = $derived(checking ? 'none' : collection.policy.mode);
  const selectable = $derived(mode !== 'none');
  const displayed = $derived(
    displayEntries(collection.rows, collection.kind, rootPositions(collection)),
  );
  const status = $derived(collection.status);
  const emptyState = $derived(
    emptyStateOf({
      rowCount: collection.rows.length,
      status,
      pageIndex: collection.pageIndex,
      query: collection.query,
    }),
  );

  // A name edit: a rename of an item, or the draft of a new child. Each is its own object, so
  // a deferred step of a replaced or finished edit sees that it is no longer `editing`.
  interface EditState {
    value: string;
    saving: boolean;
    // A library fallback is a thunk, so an open message follows a catalogue switch.
    error: string | (() => string) | undefined;
    // Whether focus is the edit's: set when its field is focused, cleared when focus leaves a
    // field that is still there. Focus left on the body by the field's removal stays its own.
    owned: boolean;
    // The edit's own field: the one rendered for it, or the one reused for it when it opened
    // (the draft moving to another parent). Focus events are judged by it, so a superseded
    // field's are ignored.
    field?: HTMLInputElement | undefined;
  }
  type Edit =
    | (EditState & { readonly kind: 'rename'; readonly id: ResourceId })
    | (EditState & {
        readonly kind: 'create';
        readonly parent: ResourceId | null;
        // The parent was a leaf when the draft opened: the draft holds its branch open until a
        // collapse is asked for or the hand-off's expansion is declined.
        leaf: boolean;
        readonly query: CollectionQuery;
        readonly page: number | undefined;
        // Where the create started, for Escape in a tree with no item to return to.
        readonly origin: Element | null;
      });
  let editing = $state<Edit | undefined>();
  const drafting = $derived(editing?.kind === 'create' ? editing : undefined);

  // The draft of a new child is a row of the tree's own, never a resource: the first child of
  // its parent, or the first root. It needs its anchor: the root list on the query and page it
  // opened on, or the parent shown, current and open.
  const DRAFT = 'd:create';
  interface DraftEntry {
    readonly kind: 'draft';
    readonly key: typeof DRAFT;
    readonly depth: number;
    readonly position: HierarchyPosition;
  }
  type TreeEntry = DisplayEntry<T> | DraftEntry;
  const anchorAt = $derived.by((): number | undefined => {
    const edit = drafting;
    if (
      edit === undefined ||
      !queriesEqual(collection.query, edit.query) ||
      collection.pageIndex !== edit.page
    ) {
      return undefined;
    }
    if (edit.parent === null) {
      return emptyState === undefined || emptyState === 'none' || emptyState === 'matches'
        ? -1
        : undefined;
    }
    const at = displayed.findIndex(
      (entry) => entry.kind === 'resource' && entry.row.record.id === edit.parent,
    );
    const entry = displayed[at];
    return entry?.kind === 'resource' && !entry.row.stale && (entry.row.expanded || edit.leaf)
      ? at
      : undefined;
  });
  // Whether the item holds the draft: its branch counts as open.
  const holdsDraft = (rowId: ResourceId) => drafting?.parent === rowId && anchorAt !== undefined;
  const depthOf = (entry: TreeEntry) => (entry.kind === 'resource' ? entry.row.depth : entry.depth);
  // The displayed entries with the draft as its group's first item; its siblings move one
  // place down and their group's size grows by one where it is known.
  const entries: readonly TreeEntry[] = $derived.by(() => {
    const at = anchorAt;
    if (at === undefined) {
      return displayed;
    }
    const depth = at < 0 ? 0 : depthOf(displayed[at]!) + 1;
    let size: number | undefined;
    let inGroup = true;
    const list: TreeEntry[] = displayed.map((entry, index) => {
      if (index <= at || !inGroup) {
        return entry;
      }
      const entryDepth = depthOf(entry);
      if (entryDepth < depth) {
        inGroup = false;
        return entry;
      }
      if (entryDepth > depth) {
        return entry;
      }
      const { positionInSet, setSize } = entry.position;
      size ??= setSize;
      return {
        ...entry,
        position: {
          ...entry.position,
          positionInSet: positionInSet + 1,
          setSize: setSize < 0 ? setSize : setSize + 1,
        },
      };
    });
    list.splice(at + 1, 0, {
      kind: 'draft',
      key: DRAFT,
      depth,
      position: {
        level: depth + 1,
        positionInSet: 1,
        setSize: size === undefined ? 1 : size < 0 ? size : size + 1,
      },
    });
    return list;
  });
  // Each entry's parent entry, by position (-1 for a root).
  const parentIndex = $derived.by(() => {
    const parents: number[] = [];
    const stack: number[] = [];
    entries.forEach((entry, index) => {
      const depth = depthOf(entry);
      stack.length = depth;
      parents.push(depth === 0 ? -1 : (stack[depth - 1] ?? -1));
      stack[depth] = index;
    });
    return parents;
  });

  // Virtualization: the window's entries, and every ancestor of each, so each rendered item
  // sits in its parent's group. Hidden spacers hold the height of the items in between.
  const virtual = $derived(props.virtualization);
  // Items that stay rendered wherever they are: the tab stop, an item being renamed or the draft
  // (each with its ancestors), and the item whose actions menu is open.
  function pins(): string[] {
    return [
      tabKey,
      editing?.kind === 'rename' ? `r:${editing.id}` : undefined,
      drafting === undefined ? undefined : DRAFT,
      menuTarget === undefined ? undefined : `r:${menuTarget}`,
      rearranger.drag.dragging === undefined ? undefined : `r:${rearranger.drag.dragging}`,
    ].filter((key): key is string => key !== undefined);
  }
  const rowWindow = createRowWindow({
    count: () => entries.length,
    key: (index) => entries[index]!.key,
    revision: () => entries,
    indexOf: (key) => indexOf.get(key),
    element: () => (virtual === undefined ? undefined : tree),
    origin: () => 0,
    virtualization: () => virtual ?? { height: '0px' },
    pins,
  });
  const layout = $derived.by(() => {
    if (virtual === undefined) {
      return undefined;
    }
    // Only the window's indexes and their ancestors: never a pass over every entry.
    const marked: Record<number, true> = {};
    const shown: number[] = [];
    for (const index of rowWindow.indexes) {
      for (let at = index; at >= 0 && marked[at] !== true; at = parentIndex[at] ?? -1) {
        marked[at] = true;
        shown.push(at);
      }
    }
    return rowWindow.layout(shown.sort((a, b) => a - b));
  });

  // Entries nested by depth: each state entry and child sits in its parent's group. `gap` is
  // the height of the undisplayed items before a node.
  interface TreeNode {
    readonly entry: TreeEntry;
    readonly children: TreeNode[];
    readonly gap: number;
  }
  const forest = $derived.by(() => {
    const roots: TreeNode[] = [];
    const stack: TreeNode[] = [];
    let end = 0;
    const place = layout ?? entries.map((_, index) => ({ index, start: 0, size: 0 }));
    for (const row of place) {
      const entry = entries[row.index]!;
      const depth = depthOf(entry);
      const node: TreeNode = { entry, children: [], gap: Math.max(row.start - end, 0) };
      end = row.start + row.size;
      (depth === 0 ? roots : (stack[depth - 1]?.children ?? roots)).push(node);
      stack.length = depth;
      stack[depth] = node;
    }
    return { roots, after: layout === undefined ? 0 : Math.max(rowWindow.total - end, 0) };
  });
  // Entry keys are tagged (`r:` for resources, `s:` for state items), so no resource id can
  // collide with a state item; controller calls always use the resource's own id.
  const indexOf = $derived(new Map(entries.map((entry, index) => [entry.key, index])));
  const rowOf = (key: string | undefined) => {
    const entry = key === undefined ? undefined : entries[indexOf.get(key) ?? -1];
    return entry?.kind === 'resource' ? entry.row : undefined;
  };

  // The tab stop: the item last focused, or after re-rendering the item at its place; at first
  // the first selected or checked visible item, else the first item.
  let activeKey = $state<string | undefined>();
  let lastIndex = 0;
  const tabKey = $derived.by(() => {
    if (activeKey !== undefined && indexOf.has(activeKey)) {
      return activeKey;
    }
    if (activeKey === undefined) {
      const selected = entries.find(
        (entry) =>
          entry.kind === 'resource' &&
          (checks === undefined
            ? collection.selection.selected.has(entry.row.record.id)
            : checks.state(entry.row.record.id) === true),
      );
      if (selected !== undefined) {
        return selected.key;
      }
    }
    return entries[Math.min(lastIndex, entries.length - 1)]?.key;
  });
  // A surviving active item's place is its latest one, for the fallback after it goes.
  $effect(() => {
    const at = activeKey === undefined ? undefined : indexOf.get(activeKey);
    if (at !== undefined) {
      lastIndex = at;
    }
  });

  let tree = $state<HTMLElement>();
  let ownsFocus = false;
  // The inline control that holds the tree's focus, kept while focus is lost to a removal.
  let inlineFocus: Element | null = null;
  function itemElement(key: string | undefined): HTMLElement | undefined {
    if (key === undefined || tree === undefined) {
      return undefined;
    }
    const index = indexOf.get(key);
    return index === undefined
      ? undefined
      : (tree.querySelector<HTMLElement>(`#${CSS.escape(`${id}-item-${index}`)}`) ?? undefined);
  }
  // Only the latest focus request is carried out: a key pressed before an item rendered
  // supersedes the earlier one.
  $effect(() => {
    if (tree !== undefined) {
      trackKeyboardInput(tree.ownerDocument);
    }
  });
  let focusIntent = 0;
  // `still`, when given, is checked again when focus moves: whether the move is still wanted.
  // The draft is reached through its field.
  function focusKey(key: string | undefined, still?: () => boolean) {
    if (key === undefined) {
      return;
    }
    activeKey = key;
    lastIndex = indexOf.get(key) ?? lastIndex;
    const intent = (focusIntent += 1);
    void tick().then(() => {
      if (intent === focusIntent && (still === undefined || still())) {
        if (virtual !== undefined) {
          rowWindow.scrollTo(key);
        }
        const element = key === DRAFT ? nameInput : itemElement(key);
        if (element !== undefined) {
          moveFocus(element);
        }
        if (virtual !== undefined && element !== undefined) {
          rowWindow.keepInView(element, () => intent === focusIntent);
        }
      }
    });
  }
  // When the focused item goes away while the tree has focus (removed, or re-rendered in a new
  // place under the same identity), focus the item now at the tab stop.
  $effect(() => {
    const key = tabKey;
    void indexOf;
    untrack(() => {
      void tick().then(() => {
        const focused = document.activeElement;
        if (ownsFocus && (focused === null || focused === document.body)) {
          itemElement(key)?.focus();
        }
      });
    });
  });

  // Why an item cannot be selected, renamed, activated or acted on: it is from an earlier
  // result, or the controller disables it. The controller alone decides which items are
  // disabled, for every selection path and every view over it; the tree's reason explains them.
  function refusal(row: CollectionRow<T> | undefined): string | undefined {
    if (row === undefined) {
      return t.actions.unavailable;
    }
    if (row.stale) {
      return t.states.loading;
    }
    return refusedById(row.record.id);
  }
  // Why a disabled resource is refused, shown or not.
  const refusedById = (rowId: ResourceId) =>
    disabledRefusal(collection, rowId, props.itemDisabledReason, t.actions.unavailable);
  const pendingOn = (rowId: ResourceId) =>
    runner.status(`row:${rowId}`)?.state === 'pending' ? t.actions.inProgress : undefined;
  const currentRow = (rowId: ResourceId) => rowOf(`r:${rowId}`);

  // Checking and ordinary selection share the row's pointer and Space entry points.
  function selectItem(rowId: ResourceId, range: boolean) {
    if (checkable !== undefined) {
      const next = checks?.toggle(rowId);
      if (next !== undefined) checkable.onChange(next);
      return;
    }
    if (!selectable || refusal(currentRow(rowId)) !== undefined) {
      return;
    }
    toggleSelection(collection, rowId, range);
  }
  function activate(rowId: ResourceId) {
    const row = currentRow(rowId);
    if (row !== undefined && refusal(row) === undefined) {
      props.onActivate?.(row.record);
    }
  }
  let previousCount = untrack(() => collection.selection.selected.size);
  $effect(() => {
    const selectedNow = collection.selection.selected.size;
    untrack(() => {
      if (selectable && selectedNow !== previousCount) {
        announcer.announce(
          t.states.selected({ count: selectedNow, countText: locale.format.number(selectedNow) }),
        );
      }
      previousCount = selectedNow;
    });
  });

  // Child loads settle once each: announce what arrived, or that it failed.
  const childNotices = createChildNotices();
  $effect(() => {
    const rows = collection.rows;
    untrack(() => {
      for (const notice of childNotices(rows)) {
        const name = props.itemLabel(notice.row.record as ResourceRecord<T>);
        if (notice.kind === 'loaded') {
          announcer.announce(t.states.loadedIn({ ...count(notice.count), name }));
        } else {
          announcer.announce(t.states.loadFailedIn({ name }), { assertive: true });
        }
      }
    });
  });

  // Actions. Menu entries are tagged, so a consumer action id never collides with Rename.
  const RENAME = 'rename';
  const itemActions = $derived((props.actions ?? []).filter((a) => a.placement !== 'bulk'));
  const runner = createActionRunner<T>(
    () => props.onAction,
    (message, assertive) => announcer.announce(message, { assertive }),
    () => t.actions,
  );
  function eventFor(action: ResourceAction<T>, record: ResourceRecord<T>): ActionEvent<T> {
    return {
      action: action.id,
      scope: 'row',
      ids: [record.id],
      records: [record],
      complete: true,
      query: collection.query,
      kind: collection.kind,
    };
  }
  // Why the row's actions and rename are unavailable right now, including a pending action.
  function unavailable(row: CollectionRow<T> | undefined): string | undefined {
    const refused = refusal(row);
    if (refused !== undefined || row === undefined) {
      return refused;
    }
    return pendingOn(row.record.id);
  }
  function allowed(action: ResourceAction<T>, row: CollectionRow<T> | undefined): true | string {
    const blocked = unavailable(row);
    if (blocked !== undefined || row === undefined) {
      return blocked ?? t.actions.unavailable;
    }
    return props.onAction === undefined
      ? t.actions.unavailable
      : eligibility(action, eventFor(action, row.record), t.actions);
  }
  // Rearranging, by drag and through the built-in Move…, Move up and Move down.
  const rearranger = createRearranger<T>({
    rearrange: () => props.rearrange,
    collection,
    messages: () => locale.messages,
    format: () => locale.format,
    entries: () => displayed,
    label: (record) => props.itemLabel(record),
    announce: (text, assertive) => announcer.announce(text, { assertive: assertive === true }),
    region: () => tree,
    itemAt: (element) => {
      const item = element.closest<HTMLElement>('[data-item-key]');
      return item === null ? undefined : { id: item.dataset['itemKey']!, element: item };
    },
    unavailable: (rowId) => unavailable(currentRow(rowId)),
    // After the move has rendered: the moved item if it is shown, else the item now at its
    // former place; focusKey reveals either in a virtualized tree.
    focus: (rowId, formerIndex) =>
      void tick().then(() => {
        const key = `r:${rowId}`;
        focusKey(indexOf.has(key) ? key : entries[Math.min(formerIndex, entries.length - 1)]?.key);
      }),
    openMove: (ids) => {
      // A move of the selection holds the selection menu until it settles.
      const fromSelection = openingFromSelection;
      openingFromSelection = false;
      props.onMoveRequest?.({
        ids,
        records: () => collection.loadedRecords(),
        commit: (chosen, target) => {
          const pending = rearranger.move(
            chosen,
            target,
            fromSelection ? selectionSourceRefusal : undefined,
          );
          if (fromSelection && pending !== undefined) {
            selectionMoving = true;
            void pending.then(() => (selectionMoving = false));
          }
        },
        returnFocus: () => itemElement(`r:${ids[0]}`) ?? itemElement(tabKey),
      });
    },
  });
  // A drag under way ends with the tree.
  $effect(() => () => rearranger.drag.dispose());
  function menuItems(row: CollectionRow<T> | undefined) {
    const items: MenuItem[] = itemActions.map((action) => {
      const state = allowed(action, row);
      return {
        id: `action:${action.id}`,
        text: action.label,
        ...(action.description === undefined ? {} : { description: action.description }),
        ...(state === true ? {} : { disabled: true, disabledReason: state }),
      };
    });
    if (props.rename !== undefined) {
      const blocked = unavailable(row);
      items.unshift({
        id: RENAME,
        text: t.tree.rename,
        ...(blocked === undefined ? {} : { disabled: true, disabledReason: blocked }),
      });
    }
    const blocked = unavailable(row);
    // Every item command acts on the opened item alone; the selection menu acts on the rest.
    items.push(
      ...rearranger
        .menuItems(row?.record.id, row === undefined ? undefined : [row.record.id])
        .map((item) =>
          blocked === undefined || item.disabled === true
            ? item
            : { ...item, disabled: true, disabledReason: blocked },
        ),
    );
    return items;
  }
  // The item an open menu acts on, fixed when the menu opens; an item that has gone or become
  // unavailable since is refused at invocation, never replaced by another.
  let menuTarget = $state<ResourceId | undefined>();
  function runAction(menuId: string) {
    const target = menuTarget;
    const row = target === undefined ? undefined : currentRow(target);
    if (row === undefined) {
      return;
    }
    if (menuId === RENAME) {
      startRename(row.record.id);
      return;
    }
    if (unavailable(row) === undefined && rearranger.run(menuId, row.record.id, [row.record.id])) {
      return;
    }
    const action = itemActions.find((candidate) => `action:${candidate.id}` === menuId);
    if (action !== undefined && allowed(action, row) === true) {
      runner.run(action, eventFor(action, row.record));
    }
  }
  // One actions menu for the tree, outside it, acting on the active item: its trigger is the
  // explicit way in, and Shift+F10, the context-menu key and a right click open it too.
  const hasMenu = $derived(
    itemActions.length > 0 || props.rename !== undefined || props.rearrange !== undefined,
  );
  let actionsMenu = $state<{ openMenu(anchor?: HTMLElement): void }>();
  const activeRow = $derived(rowOf(tabKey));
  const targetRow = $derived(menuTarget === undefined ? undefined : currentRow(menuTarget));
  // Opened for an item (Shift+F10, the context-menu key, a right click), the menu sits beside
  // that item, which is where the user is even when the toolbar has scrolled out of view.
  function openActions(rowId: ResourceId) {
    menuTarget = rowId;
    void tick().then(() => actionsMenu?.openMenu(itemElement(`r:${rowId}`)));
  }

  // The press that opens a menu from its own trigger while it is closed: a click (also Enter,
  // Space and assistive activation) or an arrow. Presses in its popup, other keys and the press
  // that closes it are not.
  function opensMenu(event: Event): boolean {
    const trigger =
      event.target instanceof Element ? event.target.closest('[aria-haspopup="menu"]') : null;
    // The popup's own state: its ARIA follows only after the native toggle event.
    const popup = trigger?.ownerDocument.getElementById(
      trigger.getAttribute('aria-controls') ?? '',
    );
    return (
      trigger !== null &&
      event.currentTarget instanceof Element &&
      event.currentTarget.contains(trigger) &&
      popup?.matches(':popover-open') === false &&
      (event.type === 'click' ||
        (event instanceof KeyboardEvent && (event.key === 'ArrowDown' || event.key === 'ArrowUp')))
    );
  }

  // The selection menu: the one way to act on the whole selection, wherever focus is. The
  // selected ids are fixed when it opens; if the selection changes while it is open, its items
  // are refused until it is opened again, and every invocation checks that once more.
  const SELECTION = 'selection:';
  const selectionActions = $derived((props.actions ?? []).filter((a) => a.placement !== 'row'));
  const hasSelectionMenu = $derived(
    mode === 'multiple' && (selectionActions.length > 0 || props.rearrange !== undefined),
  );
  const selectedIds = $derived([...collection.selection.selected]);
  let snapshot = $state<readonly ResourceId[]>([]);
  // The first change seen while a menu opening lasts holds until the next opening, even if the
  // selection is put back.
  let invalidated = $state(false);
  // A move the selection menu started, until it settles.
  let selectionMoving = $state(false);
  let openingFromSelection = false;
  const unchanged = (ids: readonly ResourceId[]) =>
    ids.length === collection.selection.selected.size &&
    ids.every((rowId) => collection.selection.selected.has(rowId));
  $effect(() => {
    if (!unchanged(snapshot)) {
      untrack(() => (invalidated = true));
    }
  });
  function captureSelection(event: Event) {
    if (opensMenu(event)) {
      snapshot = selectedIds;
      invalidated = false;
      flushSync();
    }
  }
  const selectionPending = () => selectionMoving || runner.status('selection')?.state === 'pending';
  function selectionEvent(action: ResourceAction<T>, ids: readonly ResourceId[]): ActionEvent<T> {
    const loaded = ids.flatMap((rowId) => {
      const record = collection.record(rowId);
      return record === undefined ? [] : [record];
    });
    return {
      action: action.id,
      scope: 'selection',
      ids,
      records: loaded,
      complete: loaded.length === ids.length,
      query: collection.query,
      kind: collection.kind,
    };
  }
  // A move of the selection: its sources from the current query's records, shown or not, or
  // why there are none.
  function selectionMove(ids: readonly ResourceId[]): readonly ResourceId[] | string {
    if (props.rearrange === undefined) {
      return t.actions.unavailable;
    }
    const sources = selectionSources(new Set(ids), collection.currentRecords());
    if ('missing' in sources) {
      return t.rearranging.notAllLoaded;
    }
    for (const rowId of sources.ids) {
      const reason = selectionSourceRefusal(rowId);
      if (reason !== undefined) {
        const record = collection.record(rowId);
        return sources.ids.length === 1 || record === undefined
          ? reason
          : t.rearranging.among({ name: props.itemLabel(record), reason });
      }
    }
    return sources.ids;
  }
  const currentRecordIds = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- snapshot index rebuilt from currentRecords
    const ids = new Set<ResourceId>();
    for (const record of collection.currentRecords()) {
      ids.add(record.id);
    }
    return ids;
  });
  // Why a source of a selection move cannot move now, checked when it is offered and again when
  // it is committed: one kept from an earlier query is refused as stale rows are, and one not
  // shown is judged by its record.
  function selectionSourceRefusal(rowId: ResourceId): string | undefined {
    if (!currentRecordIds.has(rowId)) {
      return t.states.loading;
    }
    const row = currentRow(rowId);
    return row === undefined ? (refusedById(rowId) ?? pendingOn(rowId)) : unavailable(row);
  }
  // The open menu's items act on `snapshot`; the trigger's state reads the current selection.
  function selectionItems(ids: readonly ResourceId[], opened: boolean): MenuItem[] {
    const refused =
      ids.length === 0
        ? t.actions.selectFirst
        : opened && (invalidated || !unchanged(ids))
          ? t.actions.selectionChanged
          : selectionPending()
            ? t.actions.inProgress
            : undefined;
    const items: MenuItem[] = selectionActions.map((action) => {
      const state =
        refused ??
        (props.onAction === undefined
          ? t.actions.unavailable
          : eligibility(action, selectionEvent(action, ids), t.actions));
      return {
        id: `${SELECTION}${action.id}`,
        text: action.label,
        ...(action.description === undefined ? {} : { description: action.description }),
        ...(state === true ? {} : { disabled: true, disabledReason: state }),
      };
    });
    if (props.rearrange !== undefined) {
      const sources = refused ?? selectionMove(ids);
      items.push({
        id: MOVE,
        text: t.rearranging.move,
        ...(typeof sources === 'string' ? { disabled: true, disabledReason: sources } : {}),
      });
    }
    return items;
  }
  // Checked again at invocation: an item rendered before a change can still be activated.
  function runSelection(menuId: string) {
    const ids = snapshot;
    if (ids.length === 0 || invalidated || !unchanged(ids) || selectionPending()) {
      return;
    }
    if (menuId === MOVE) {
      const sources = selectionMove(ids);
      if (typeof sources !== 'string') {
        openingFromSelection = true;
        rearranger.run(MOVE, sources[0]!, sources, selectionSourceRefusal);
        openingFromSelection = false;
      }
      return;
    }
    const action = selectionActions.find((candidate) => `${SELECTION}${candidate.id}` === menuId);
    const event = action === undefined ? undefined : selectionEvent(action, ids);
    if (
      action !== undefined &&
      event !== undefined &&
      props.onAction !== undefined &&
      eligibility(action, event, t.actions) === true
    ) {
      runner.run(action, event);
    }
  }

  // Name edits, one at a time: a rename, or the draft of a new child. One field serves both.
  let nameInput = $state<HTMLInputElement>();
  const fieldHasFocus = () => nameInput != null && document.activeElement === nameInput;
  // While an edit's field is rendered, it is the tree's one Tab stop.
  const fieldOpen = $derived(editing !== undefined && nameInput != null);
  const onBody = () => document.activeElement === null || document.activeElement === document.body;
  // Whether focus is still the edit's: in its open field, or on the body after the field went.
  const owns = (edit: Edit) => (editing === edit && fieldHasFocus()) || (edit.owned && onBody());
  function openEdit(edit: Edit) {
    editing = edit;
    const live = editing;
    void tick().then(() => {
      if (editing === live && nameInput != null) {
        live.field = nameInput;
        nameInput.focus();
        nameInput.select();
      }
    });
  }
  function startRename(rowId: ResourceId) {
    const row = currentRow(rowId);
    if (props.rename === undefined || unavailable(row) !== undefined || editing?.saving === true) {
      return;
    }
    openEdit({
      kind: 'rename',
      id: rowId,
      value: props.itemLabel(row!.record),
      saving: false,
      error: undefined,
      owned: false,
    });
  }

  /**
   * Shows a name field for a new child of `parent` (`null`: the root; omitted: the active item,
   * or the root when there is none) and focuses it. `false` when it cannot open: no `create`, a
   * parent not shown or unavailable, a root list not shown or past its first page, or another
   * name being saved.
   */
  export function startCreate(parent?: ResourceId | null): boolean {
    if (props.create === undefined || editing?.saving === true) {
      return false;
    }
    const target = parent === undefined ? (rowOf(activeKey)?.record.id ?? null) : parent;
    let leaf = false;
    if (target === null) {
      if (
        (collection.pageIndex ?? 1) > 1 ||
        (emptyState !== undefined && emptyState !== 'none' && emptyState !== 'matches')
      ) {
        return false;
      }
    } else {
      const row = currentRow(target);
      if (row === undefined || unavailable(row) !== undefined) {
        return false;
      }
      leaf = !row.expandable;
      collection.expand(target);
    }
    openEdit({
      kind: 'create',
      parent: target,
      leaf,
      query: collection.query,
      page: collection.pageIndex,
      origin: document.activeElement,
      value: '',
      saving: false,
      error: undefined,
      owned: false,
    });
    return true;
  }

  // Escape cancels and returns to where the edit started; leaving the field cancels without
  // pulling focus back.
  function cancelEdit(edit: Edit, restore: boolean) {
    if (editing !== edit || edit.saving) {
      return;
    }
    editing = undefined;
    if (edit.kind === 'rename') {
      if (restore) {
        focusKey(`r:${edit.id}`);
      }
      return;
    }
    const parentKey =
      edit.parent !== null && currentRow(edit.parent) !== undefined
        ? `r:${edit.parent}`
        : undefined;
    if (!restore) {
      if (parentKey !== undefined) {
        activeKey = parentKey;
      }
    } else if (parentKey !== undefined || tabKey !== undefined) {
      focusKey(parentKey ?? tabKey);
    } else if (edit.origin instanceof HTMLElement && edit.origin.isConnected) {
      const origin = edit.origin;
      void tick().then(() => moveFocus(origin));
    }
  }

  // The draft ends without its item: its anchor went, it was collapsed, or its item is not
  // shown. Focus, only while the draft had it, goes to the parent, else the tab stop.
  function retire(edit: Edit, reason?: string) {
    if (editing !== edit || edit.kind !== 'create') {
      return;
    }
    const owned = owns(edit);
    editing = undefined;
    if (reason !== undefined) {
      announcer.announce(reason, { assertive: true });
    }
    if (owned) {
      const parentKey =
        edit.parent !== null && currentRow(edit.parent) !== undefined
          ? `r:${edit.parent}`
          : undefined;
      focusKey(parentKey ?? tabKey, () => owns(edit));
    }
  }
  $effect(() => {
    const edit = drafting;
    if (edit !== undefined && anchorAt === undefined) {
      untrack(() => retire(edit));
    }
  });
  // A leaf's grace lasts until its branch first really opens; from then on a collapse ends the
  // draft.
  $effect(() => {
    const edit = drafting;
    if (edit?.leaf === true && edit.parent !== null && currentRow(edit.parent)?.expanded === true) {
      untrack(() => (edit.leaf = false));
    }
  });

  // Why an edit cannot be submitted now, before any validation.
  function editRefusal(edit: Edit): string | (() => string) | undefined {
    if (edit.kind === 'rename') {
      const row = currentRow(edit.id);
      return unavailable(row) ?? (row === undefined ? () => t.actions.unavailable : undefined);
    }
    const parent = edit.parent === null ? undefined : currentRow(edit.parent);
    return anchorAt === undefined || (edit.parent !== null && unavailable(parent) !== undefined)
      ? t.actions.unavailable
      : undefined;
  }

  // Whether the edit may go on now: still the open edit, not saving, its handler still given
  // and its target still eligible. A rename keeps its field with the reason; a draft whose
  // place has gone ends, and an edit whose handler was taken away ends.
  function proceed(edit: Edit): boolean {
    if (editing !== edit || edit.saving) {
      return false;
    }
    if ((edit.kind === 'rename' ? props.rename : props.create) === undefined) {
      editing = undefined;
      return false;
    }
    const blocked = editRefusal(edit);
    if (blocked === undefined) {
      return true;
    }
    if (edit.kind === 'create') {
      retire(edit, wording(blocked));
    } else {
      edit.error = blocked;
      announcer.announce(wording(blocked), { assertive: true });
    }
    return false;
  }

  async function submitEdit(edit: Edit) {
    if (!proceed(edit)) {
      return;
    }
    const value = edit.value.trim();
    const invalid =
      value === ''
        ? () => t.tree.enterName
        : edit.kind === 'rename'
          ? props.rename?.validate?.(value, currentRow(edit.id)!.record)
          : props.create?.validate?.(value, edit.parent);
    // The validator is the application's code and may have changed anything: check again
    // before either outcome is used, so a replaced or ended edit says nothing.
    if (!proceed(edit)) {
      return;
    }
    if (invalid !== undefined) {
      edit.error = invalid;
      announcer.announce(wording(invalid), { assertive: true });
      return;
    }
    edit.saving = true;
    edit.error = undefined;
    try {
      if (edit.kind === 'rename') {
        await props.rename!.submit(currentRow(edit.id)!.record, value);
        if (editing === edit) {
          const owned = owns(edit);
          editing = undefined;
          announcer.announce(t.tree.renamed({ name: value }));
          // Focus follows the item only while the edit still had it.
          if (owned) {
            focusKey(`r:${edit.id}`, () => owns(edit));
          }
        }
      } else {
        const created = await props.create!.submit(edit.parent, value);
        announcer.announce(t.tree.created({ name: value }));
        await handOff(edit, created);
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message !== ''
          ? error.message
          : () => (edit.kind === 'rename' ? t.tree.renameFailed : t.tree.createFailed);
      announcer.announce(wording(message), { assertive: true });
      // A draft that has already ended keeps nothing editable.
      if (editing === edit) {
        edit.saving = false;
        edit.error = message;
        if (owns(edit)) {
          void tick().then(() => {
            if (editing === edit && owns(edit)) nameInput?.focus();
          });
        }
      }
    }
  }

  // The command has created the resource and published its record: the draft gives way to the
  // item, which takes focus if the draft had it; a parent that was a leaf now opens for it.
  async function handOff(edit: Edit & { kind: 'create' }, created: ResourceId) {
    await tick();
    const parent = edit.parent === null ? undefined : currentRow(edit.parent);
    if (editing === edit && parent?.expandable === true && !parent.expanded) {
      // A declined expansion is now a collapse, which ends the draft.
      edit.leaf = false;
      collection.expand(parent.record.id);
      await tick();
    }
    if (editing !== edit) {
      return;
    }
    const row = currentRow(created);
    if (row === undefined || row.stale) {
      retire(edit);
      return;
    }
    const owned = owns(edit);
    editing = undefined;
    if (owned) {
      focusKey(`r:${created}`, () => owns(edit));
    }
  }

  // Keys on an item.
  const navigation = createTreeNavigation();
  // The displayed entries as the keyboard model reads them, rendered or not.
  const treeModel: TreeModel = {
    count: () => entries.length,
    item(index) {
      const entry = entries[index]!;
      if (entry.kind !== 'resource') {
        return { depth: entry.depth, expandable: false, expanded: false };
      }
      const held = holdsDraft(entry.row.record.id);
      return {
        depth: entry.row.depth,
        expandable: entry.row.expandable || held,
        expanded: entry.row.expanded || held,
      };
    },
    // The draft has no name to match.
    label(index) {
      const entry = entries[index]!;
      return entry.kind === 'resource'
        ? props.itemLabel(entry.row.record)
        : entry.kind === 'draft'
          ? ''
          : stateText(entry);
    },
  };
  function announceStep(result: ExpandAllResult) {
    if (result.refused === 'searching') {
      announcer.announce(t.tree.expandAllWhileSearching);
    } else if (result.stopped !== undefined) {
      announcer.announce(t.tree.expandLimit(count(result.added)));
    }
  }

  const controlCandidates =
    'a[href], button, input:not([type="hidden"]), select, textarea, [contenteditable="true"], [tabindex]';
  const inlineControls = new WeakMap<HTMLElement, () => HTMLElement[]>();
  function controlHost(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>('[data-tree-controls]') : null;
  }

  function isRowSurface(target: EventTarget | null): boolean {
    return (
      target instanceof Element &&
      controlHost(target) === null &&
      target.closest('input, button.hielo-expand, .hielo-grip') === null
    );
  }

  let revision = untrack(() => collection.viewRevision);
  $effect(() => {
    const next = collection.viewRevision;
    untrack(() => {
      if (next !== revision && tree) {
        revision = next;
        tree.scrollTop = 0;
        if (tree.getBoundingClientRect().top < 0) {
          tree.scrollIntoView({ block: 'start' });
        }
      }
    });
  });

  // A browser may report dblclick as a MouseEvent, even after two touch contacts.
  let rowPressedByTouch = false;

  function manageControls(host: HTMLElement): () => void {
    const item = host.parentElement;
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, not state
    const original = new Map<HTMLElement, string | null>();
    function restore(element: HTMLElement, tabIndex: string | null) {
      if (tabIndex === null) element.removeAttribute('tabindex');
      else element.setAttribute('tabindex', tabIndex);
    }
    const available = () =>
      [...host.querySelectorAll<HTMLElement>(controlCandidates)].filter(
        (element) =>
          original.has(element) &&
          !element.matches(':disabled') &&
          element.closest('[hidden], [inert]') === null &&
          (element.checkVisibility?.({ visibilityProperty: true }) ??
            element.getClientRects().length > 0),
      );
    function update() {
      let removedFocus = false;
      for (const [element, tabIndex] of original) {
        if (!host.contains(element)) {
          restore(element, tabIndex);
          original.delete(element);
          removedFocus ||= element === inlineFocus;
        }
      }
      for (const element of host.querySelectorAll<HTMLElement>(controlCandidates)) {
        if (
          !original.has(element) &&
          element.tabIndex >= 0 &&
          element.closest('dialog, [popover]') === null
        ) {
          original.set(element, element.getAttribute('tabindex'));
          element.tabIndex = -1;
        }
      }
      const controls = available();
      if (controls.length > 0) item?.setAttribute('aria-keyshortcuts', 'Shift+F2');
      else item?.removeAttribute('aria-keyshortcuts');
      const document = host.ownerDocument;
      const focused = document.activeElement;
      // Firefox and WebKit send no focusout when the focused control is removed: focus is
      // left on the body, so the removal itself returns it to the item.
      const lost = removedFocus && focused === document.body;
      if (
        lost ||
        (focused instanceof HTMLElement &&
          host.contains(focused) &&
          focused.closest('dialog, [popover]') === null &&
          !controls.includes(focused))
      ) {
        const control = inlineFocus;
        focusKey(item?.dataset['entryKey'], () => {
          const active = document.activeElement;
          return inlineFocus === control && (active === focused || active === document.body);
        });
      }
    }
    inlineControls.set(host, available);
    const observer = new MutationObserver(update);
    observer.observe(host, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: [
        'href',
        'type',
        'contenteditable',
        'disabled',
        'hidden',
        'inert',
        'class',
        'style',
      ],
    });
    untrack(update);
    return () => {
      observer.disconnect();
      inlineControls.delete(host);
      item?.removeAttribute('aria-keyshortcuts');
      for (const [element, tabIndex] of original) restore(element, tabIndex);
    };
  }

  // Collapsing the branch that holds the draft ends the draft.
  function collapse(rowId: ResourceId) {
    if (drafting !== undefined && holdsDraft(rowId)) {
      retire(drafting);
    }
    collection.collapse(rowId);
  }

  function onItemKeydown(event: KeyboardEvent, entry: DisplayEntry<T>) {
    if (event.defaultPrevented) {
      return;
    }
    if (event.target !== event.currentTarget) {
      if (event.target instanceof Element && event.target.closest('dialog, [popover]') !== null) {
        return;
      }
      const host = controlHost(event.target);
      const controls = host === null ? undefined : inlineControls.get(host)?.();
      if (controls !== undefined && event.key === 'Escape') {
        event.preventDefault();
        focusKey(entry.key);
      } else if (controls !== undefined && event.key === 'Tab') {
        const at = controls.indexOf(event.target as HTMLElement);
        const next = controls[at + (event.shiftKey ? -1 : 1)];
        if (at >= 0 && next !== undefined) {
          event.preventDefault();
          moveFocus(next);
        } else if (at === 0 && event.shiftKey) {
          event.preventDefault();
          focusKey(entry.key);
        }
      }
      return;
    }
    if (event.key === 'F2' && event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const host = (event.currentTarget as HTMLElement).querySelector<HTMLElement>(
        '[data-tree-controls]',
      );
      const first = host === null ? undefined : inlineControls.get(host)?.()[0];
      if (first !== undefined) {
        event.preventDefault();
        moveFocus(first);
      }
      return;
    }
    const index = indexOf.get(entry.key);
    if (index === undefined) {
      return;
    }
    const command = navigation.command(event, index, treeModel);
    if (command === undefined) {
      return;
    }
    const record = entry.kind === 'resource' ? entry.row.record : undefined;
    if (command.kind === 'menu' && (!hasMenu || record === undefined)) {
      return;
    }
    event.preventDefault();
    switch (command.kind) {
      case 'focus':
        focusKey(entries[command.index]?.key);
        break;
      case 'expand':
      case 'collapse': {
        const target = entries[command.index];
        if (target?.kind === 'resource') {
          if (command.kind === 'expand') {
            collection.expand(target.row.record.id);
          } else {
            collapse(target.row.record.id);
          }
        }
        break;
      }
      case 'expand-siblings':
        if (record !== undefined) {
          announceStep(collection.expandSiblings(record.id));
        }
        break;
      case 'activate':
        if (record !== undefined) {
          activate(record.id);
        } else {
          stateAction(entry);
        }
        break;
      case 'select':
      case 'range':
        if (record !== undefined && (!checking || command.kind === 'select')) {
          selectItem(record.id, command.kind === 'range');
        }
        break;
      case 'rename':
        if (record !== undefined) {
          startRename(record.id);
        }
        break;
      case 'menu':
        if (record !== undefined) {
          openActions(record.id);
        }
        break;
    }
  }
  function stateAction(entry: DisplayEntry<T>) {
    if (entry.kind === 'error') {
      collection.retry(entry.parent.record.id);
    } else if (entry.kind === 'more') {
      collection.loadMore(entry.parent.record.id);
    }
  }

  function onFocusin(event: FocusEvent) {
    ownsFocus = true;
    inlineFocus =
      event.target instanceof Element &&
      event.target.closest('dialog, [popover]') === null &&
      controlHost(event.target) !== null
        ? event.target
        : null;
    const item = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]');
    const key = item?.dataset['entryKey'];
    if (key !== undefined && (event.target === item || inlineFocus !== null)) {
      activeKey = key;
      lastIndex = indexOf.get(key) ?? lastIndex;
    }
  }
  function onFocusout(event: FocusEvent) {
    const to = event.relatedTarget;
    if (to instanceof Node && tree?.contains(to)) {
      return;
    }
    if (to !== null) {
      ownsFocus = false;
      inlineFocus = null;
      return;
    }
    // Focus went nowhere: only a removal keeps ownership, so the replacement can be focused.
    const from = event.target;
    const wasInline = inlineFocus !== null;
    const host = controlHost(from);
    queueMicrotask(() => {
      const available =
        from instanceof HTMLElement && host !== null && inlineControls.get(host)?.().includes(from);
      if (
        wasInline &&
        !available &&
        tree !== undefined &&
        tree.ownerDocument.activeElement === tree.ownerDocument.body
      ) {
        const key = activeKey ?? tabKey;
        focusKey(key !== undefined && indexOf.has(key) ? key : tabKey);
      } else if (from instanceof Node && from.isConnected) {
        ownsFocus = false;
        inlineFocus = null;
      }
    });
  }

  const skeletonRows = $derived(Math.min(collection.query.page?.size ?? 5, 5));

  // The text of a state item: what it shows and what it is called.
  function stateText(entry: DisplayEntry<T>): string {
    if (entry.kind === 'resource') {
      return '';
    }
    const name = props.itemLabel(entry.parent.record);
    switch (entry.kind) {
      case 'loading':
        return t.states.loadingIn({ name });
      case 'error':
        return t.states.loadFailedInRetry({ name });
      case 'more':
        return t.states.showMoreIn({ name });
      default:
        return t.states.noItemsIn({ name });
    }
  }
</script>

{#snippet stateLabel(entry: DisplayEntry<T>, labelId: string)}
  {#if entry.kind === 'loading'}
    <Spinner />
    <span class="hielo-tree__hint" id={labelId}>{stateText(entry)}</span>
  {:else if entry.kind === 'error'}
    <Icon name="error" />
    <span class="hielo-tree__error" id={labelId}>{stateText(entry)}</span>
  {:else if entry.kind === 'more'}
    <span class="hielo-tree__more" id={labelId}>{stateText(entry)}</span>
  {:else}
    <span class="hielo-tree__hint" id={labelId}>{stateText(entry)}</span>
  {/if}
{/snippet}

{#snippet spacer(height: number)}
  {#if height > 0}
    <li class="hielo-tree__spacer" aria-hidden="true" style:block-size="{height}px"></li>
  {/if}
{/snippet}

<!-- The name field of a rename or the draft; it holds focus while the edit lasts. -->
{#snippet nameField(edit: Edit, label: string)}
  <input
    bind:this={nameInput}
    {@attach (field: HTMLInputElement) => {
      // A field rendered again for the open edit (its branch reopened) is its field now.
      untrack(() => {
        if (editing !== undefined) editing.field = field;
      });
    }}
    class="hielo-tree__rename"
    aria-label={label}
    aria-invalid={edit.error === undefined ? undefined : 'true'}
    aria-describedby={edit.error === undefined ? undefined : `${id}-rename-error`}
    readonly={edit.saving}
    bind:value={edit.value}
    onfocus={(event) => {
      if (editing?.field === event.currentTarget) editing.owned = true;
    }}
    onkeydown={(event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        void submitEdit(edit);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        cancelEdit(edit, true);
      }
    }}
    onblur={(event) => {
      // Only the open edit's own field counts. Focus that goes somewhere is no longer the
      // edit's; focus that goes nowhere stays its own only when the field was removed (and not
      // when it was focused again).
      const field = event.currentTarget;
      const edit = editing;
      if (edit === undefined || edit.field !== field) {
        return;
      }
      if (event.relatedTarget !== null) {
        edit.owned = false;
      } else {
        queueMicrotask(() => {
          if (field.isConnected && document.activeElement !== field) edit.owned = false;
        });
      }
      if (!edit.saving && edit.error === undefined) {
        cancelEdit(edit, false);
      }
    }}
  />
  {#if edit.error !== undefined}
    <span class="hielo-tree__error" id="{id}-rename-error">{wording(edit.error)}</span>
  {/if}
{/snippet}

{#snippet branch(nodes: readonly TreeNode[])}
  {#each nodes as node (node.entry.key)}
    {@const entry = node.entry}
    {@const n = indexOf.get(entry.key) ?? 0}
    {@render spacer(node.gap)}
    {#if entry.kind === 'resource'}
      {@const row = entry.row}
      {@const record = row.record}
      {@const name = props.itemLabel(record)}
      {@const reason = disabledReason(record.id)}
      {@const isSelected = !checking && collection.selection.selected.has(record.id)}
      {@const isChecked = checks?.state(record.id)}
      {@const edit = editing?.kind === 'rename' && editing.id === record.id ? editing : undefined}
      {@const held = holdsDraft(record.id)}
      {@const open = row.expanded || held}
      {@const hasVisibleChildren = open && node.children.length > 0}
      <!--
        The item is the row; its open children follow it in a group the item owns, so the
        item's name and visible text are its own row only (WAI-ARIA tree view pattern).
      -->
      <li class="hielo-tree__node" role="none">
        <div
          id="{id}-item-{n}"
          class="hielo-tree__item hielo-tree__row"
          class:hielo-tree__row--selected={isSelected}
          data-index={n}
          {@attach virtual === undefined ? undefined : rowWindow.measure}
          role="treeitem"
          tabindex={tabKey === entry.key && !fieldOpen ? 0 : -1}
          data-entry-key={entry.key}
          aria-labelledby={[
            `${id}-label-${n}`,
            props.detail && edit === undefined ? `${id}-detail-${n}` : undefined,
            reason === undefined ? undefined : `${id}-reason-${n}`,
            edit?.error === undefined ? undefined : `${id}-rename-error`,
          ]
            .filter(Boolean)
            .join(' ')}
          data-label={name}
          aria-level={entry.position.level}
          aria-posinset={entry.position.positionInSet}
          aria-setsize={entry.position.setSize}
          aria-expanded={row.expandable || held ? open : undefined}
          aria-selected={selectable ? isSelected : undefined}
          aria-checked={isChecked}
          aria-owns={hasVisibleChildren ? `${id}-group-${n}` : undefined}
          data-item-key={record.id}
          data-stale={row.stale ? '' : undefined}
          class:hielo-tree__row--branch={props.branchConnectors && hasVisibleChildren}
          class:hielo-tree__row--draggable={props.rearrange !== undefined}
          style:--_hielo-level={entry.position.level}
          onpointerdown={(event) => {
            if (event.isPrimary && event.button === 0) {
              rowPressedByTouch = event.pointerType === 'touch';
            }
            if (props.rearrange !== undefined && edit === undefined && isRowSurface(event.target)) {
              rearranger.drag.pointerdown(event, record.id, 'item');
            }
          }}
          onkeydown={(event) => onItemKeydown(event, entry)}
          oncontextmenu={(event) => {
            if (
              hasMenu &&
              !event.defaultPrevented &&
              controlHost(event.target) === null &&
              (event.target as Element).closest('input') === null
            ) {
              event.preventDefault();
              focusKey(entry.key);
              afterContextPress(event, () => openActions(record.id));
            }
          }}
          onclick={(event) => {
            if (isRowSurface(event.target)) {
              focusKey(entry.key);
              selectItem(record.id, event.shiftKey);
            }
          }}
          ondblclick={(event) => {
            if (!rowPressedByTouch && isRowSurface(event.target)) activate(record.id);
          }}
        >
          {#if props.rearrange !== undefined && edit === undefined}
            <!-- A touch drag starts here; the keyboard ways are Move… and Move up/down. -->
            <span
              class="hielo-grip"
              aria-hidden="true"
              onpointerdown={(event) => {
                event.stopPropagation();
                rearranger.drag.pointerdown(event, record.id, 'grip');
              }}
            >
              <Icon name="grip" />
            </span>
          {/if}
          <ExpandToggle
            expandable={row.expandable || held}
            expanded={open}
            glyph={props.disclosureGlyph}
            onToggle={() => {
              focusKey(entry.key);
              if (open) collapse(record.id);
              else collection.expand(record.id);
            }}
          />
          {#if checking}
            <span class="hielo-tree__check" data-checked={isChecked} aria-hidden="true"></span>
          {/if}
          {#if edit !== undefined}
            <span class="hielo-visually-hidden" id="{id}-label-{n}">{name}</span>
            {@render nameField(edit, t.tree.renameItem({ name }))}
          {:else}
            {#if props.icon}{@render props.icon(row)}{/if}
            <span class="hielo-tree__label" id="{id}-label-{n}">{name}</span>
            {#if props.detail}
              <span class="hielo-tree__detail" id="{id}-detail-{n}">
                {@render props.detail(row)}
              </span>
            {/if}
          {/if}
          {#if reason !== undefined}
            <span class="hielo-tree__hint" id="{id}-reason-{n}">{reason}</span>
          {/if}
          {#if props.controls && edit === undefined && refusal(row) === undefined}
            <div class="hielo-tree__controls" data-tree-controls {@attach manageControls}>
              {@render props.controls(row)}
            </div>
          {/if}
        </div>
        {#if hasVisibleChildren}
          <ul
            role="group"
            class="hielo-tree__group"
            class:hielo-tree__group--connectors={props.branchConnectors}
            id="{id}-group-{n}"
            style:--_hielo-level={props.branchConnectors ? entry.position.level : undefined}
          >
            {@render branch(node.children)}
          </ul>
        {/if}
      </li>
    {:else if entry.kind === 'draft'}
      {@const parent = drafting?.parent == null ? undefined : collection.record(drafting.parent)}
      {@const label =
        parent === undefined ? t.tree.newItem : t.tree.newItemIn({ name: props.itemLabel(parent) })}
      <!-- The draft of a new child: a row of the tree's own whose one control is its field. -->
      <li class="hielo-tree__node" role="none">
        <div
          id="{id}-item-{n}"
          class="hielo-tree__item hielo-tree__row"
          data-index={n}
          {@attach virtual === undefined ? undefined : rowWindow.measure}
          role="treeitem"
          tabindex="-1"
          data-entry-key={entry.key}
          data-item-draft=""
          aria-labelledby={[
            `${id}-label-${n}`,
            drafting?.error === undefined ? undefined : `${id}-rename-error`,
          ]
            .filter(Boolean)
            .join(' ')}
          aria-level={entry.position.level}
          aria-posinset={entry.position.positionInSet}
          aria-setsize={entry.position.setSize}
          aria-selected={selectable ? false : undefined}
          style:--_hielo-level={entry.position.level}
        >
          <span class="hielo-expand-spacer" aria-hidden="true"></span>
          <span class="hielo-visually-hidden" id="{id}-label-{n}">{label}</span>
          {#if drafting !== undefined}{@render nameField(drafting, label)}{/if}
        </div>
      </li>
    {:else}
      <li class="hielo-tree__node" role="none">
        <div
          id="{id}-item-{n}"
          class="hielo-tree__item hielo-tree__row hielo-tree__item--state"
          data-index={n}
          {@attach virtual === undefined ? undefined : rowWindow.measure}
          role="treeitem"
          tabindex={tabKey === entry.key && !fieldOpen ? 0 : -1}
          data-entry-key={entry.key}
          aria-labelledby="{id}-label-{n}"
          data-label={stateText(entry)}
          aria-level={entry.position.level}
          aria-posinset={entry.position.positionInSet}
          aria-setsize={entry.position.setSize}
          aria-selected={selectable ? false : undefined}
          data-item-state={entry.key}
          style:--_hielo-level={entry.position.level}
          onkeydown={(event) => onItemKeydown(event, entry)}
          onclick={() => {
            focusKey(entry.key);
            stateAction(entry);
          }}
        >
          <span class="hielo-expand-spacer" aria-hidden="true"></span>
          {@render stateLabel(entry, `${id}-label-${n}`)}
        </div>
      </li>
    {/if}
  {/each}
{/snippet}

<div
  class="hielo-tree"
  aria-busy={status === 'loading' || emptyState === 'loading' ? 'true' : undefined}
>
  {#if emptyState === 'loading'}
    <Skeleton variant="items" rows={skeletonRows} label={t.states.loading} />
  {:else if emptyState === 'failed'}
    {#if props.error}
      {@render props.error(collection.error, () => collection.reload())}
    {:else}
      <ErrorState
        message={errorText(collection.error, t.states)}
        onRetry={retryable(collection.error) ? () => collection.reload() : undefined}
      />
    {/if}
  {:else if emptyState !== undefined && !(drafting?.parent === null && anchorAt !== undefined)}
    <CollectionEmptyState {collection} kind={emptyState} empty={props.empty} />
  {:else}
    {#if status === 'error'}
      <div class="hielo-tree__alert {rowClass}">
        <StatusIndicator type="error">{refreshText(collection.error, t.states)}</StatusIndicator>
        {#if retryable(collection.error)}
          <Button onclick={() => collection.reload()}>{t.states.retry}</Button>
        {/if}
      </div>
    {/if}
    {#if hasMenu || hasSelectionMenu}
      <div class="hielo-tree__toolbar {rowClass}">
        {#if hasSelectionMenu}
          {@const selectedText = t.states.selected(count(selectedIds.length))}
          {@const available = selectionItems(selectedIds, false)}
          {@const status = runner.status('selection')}
          <span class="hielo-tree__count">{selectedText}</span>
          <!-- The selected ids are fixed by the press that opens the menu. -->
          <div
            class="hielo-tree__selection-menu"
            onclickcapture={captureSelection}
            onkeydowncapture={captureSelection}
            role="presentation"
          >
            <Menu
              label={t.actions.actions}
              ariaLabel={t.actions.actionsFor({ name: selectedText })}
              items={selectionItems(snapshot, true)}
              disabled={available.every((item) => item.disabled === true)}
              disabledReason={selectedIds.length === 0
                ? t.actions.selectFirst
                : selectionPending()
                  ? t.actions.inProgress
                  : t.actions.noneApplies}
              onItemClick={(menuId) => runSelection(menuId)}
            />
          </div>
          {#if status?.state === 'pending'}
            <StatusIndicator type="in-progress">
              {t.actions.pending({ label: status.label })}
            </StatusIndicator>
          {:else if status?.state === 'failed'}
            <StatusIndicator type="error">
              {t.actions.failedWith({
                label: status.label,
                message: status.message ?? t.actions.failed,
              })}
            </StatusIndicator>
          {/if}
        {/if}
        {#if hasMenu}
          {@const shown = menuTarget === undefined ? activeRow : targetRow}
          {@const pending =
            shown === undefined ? undefined : runner.status(`row:${shown.record.id}`)}
          <!-- The press that opens the menu fixes the active item as its target for its lifetime. -->
          <div
            class="hielo-tree__menu {rowClass}"
            onclickcapture={(event) => {
              if (opensMenu(event)) menuTarget = activeRow?.record.id;
            }}
            onkeydowncapture={(event) => {
              if (opensMenu(event)) menuTarget = activeRow?.record.id;
            }}
            role="presentation"
          >
            <Menu
              bind:this={actionsMenu}
              label={t.actions.actions}
              ariaLabel={shown === undefined
                ? t.actions.actions
                : t.actions.actionsFor({ name: props.itemLabel(shown.record) })}
              returnFocus={() => itemElement(tabKey)}
              items={menuItems(shown)}
              disabled={shown === undefined}
              disabledReason={t.actions.chooseItem}
              onItemClick={(menuId) => runAction(menuId)}
            />
            {#if pending?.state === 'pending'}
              <StatusIndicator type="in-progress">
                {t.actions.pending({ label: pending.label })}
              </StatusIndicator>
            {:else if pending?.state === 'failed'}
              <StatusIndicator type="error">
                {t.actions.failedWith({
                  label: pending.label,
                  message: pending.message ?? t.actions.failed,
                })}
              </StatusIndicator>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
    <ul
      bind:this={tree}
      class="hielo-tree__tree"
      role="tree"
      aria-label={props.label}
      aria-multiselectable={checking || mode === 'multiple' ? 'true' : undefined}
      aria-busy={status === 'loading' ? 'true' : undefined}
      onfocusin={onFocusin}
      onfocusout={onFocusout}
      style:block-size={declarationValue(virtual?.height)}
      style:overflow-y={virtual === undefined ? undefined : 'auto'}
    >
      {@render branch(forest.roots)}
      {@render spacer(forest.after)}
    </ul>
  {/if}
  <LiveRegion {announcer} />
</div>

<style>
  .hielo-tree {
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
  }

  .hielo-tree__tree,
  .hielo-tree__group {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hielo-tree__node {
    display: block;
  }

  .hielo-tree__spacer {
    display: block;
    padding: 0;
    margin: 0;
  }

  .hielo-tree__item {
    outline: none;
  }

  .hielo-tree__row {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-2);
    min-height: var(--hielo-row-height);
    padding-inline: calc(var(--hielo-tree-indent) * (var(--_hielo-level) - 1)) var(--hielo-space-3);
    border-radius: var(--hielo-radius-1);
    cursor: default;
  }

  .hielo-tree__row > :global(.hielo-expand:dir(rtl)) {
    --_hielo-expand-collapsed-rotation: 90deg;
  }

  /* Keep branch lines in the indentation gutter. The last visible sibling ends at its row. */
  .hielo-tree__group--connectors {
    --_hielo-branch-inline-start: calc(var(--hielo-tree-indent) * (var(--_hielo-level) - 0.5));
  }

  .hielo-tree__row--branch,
  .hielo-tree__group--connectors > li,
  .hielo-tree__group--connectors > .hielo-tree__node > .hielo-tree__row {
    position: relative;
  }

  .hielo-tree__row--branch::after,
  .hielo-tree__group--connectors > li:not(:last-child)::before,
  .hielo-tree__group--connectors > .hielo-tree__node > .hielo-tree__row::before {
    position: absolute;
    z-index: 1;
    pointer-events: none;
    content: '';
  }

  .hielo-tree__row--branch::after {
    inset-block: calc(50% + 0.5em) 0;
    inset-inline-start: calc(var(--hielo-tree-indent) * (var(--_hielo-level) - 0.5));
    border-inline-start: 1px solid var(--hielo-color-border-control);
  }

  .hielo-tree__group--connectors > li:not(:last-child)::before {
    inset-block: 0;
    inset-inline-start: var(--_hielo-branch-inline-start);
    border-inline-start: 1px solid var(--hielo-color-border-control);
  }

  .hielo-tree__group--connectors > .hielo-tree__node > .hielo-tree__row::before {
    inset-block: 0 50%;
    inset-inline-start: var(--_hielo-branch-inline-start);
    inline-size: calc(var(--hielo-tree-indent) / 2);
    box-sizing: border-box;
    border-block-end: 1px solid var(--hielo-color-border-control);
  }

  .hielo-tree__group--connectors > .hielo-tree__node:last-child > .hielo-tree__row::before {
    border-inline-start: 1px solid var(--hielo-color-border-control);
  }

  .hielo-tree__item:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-tree__row:hover,
  .hielo-tree__row--selected {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-tree__item[data-stale] {
    opacity: 0.55;
  }

  .hielo-tree__check {
    display: grid;
    flex: none;
    place-items: center;
    box-sizing: border-box;
    inline-size: 1rem;
    block-size: 1rem;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: 3px;
  }

  .hielo-tree__check:not([data-checked]) {
    visibility: hidden;
  }

  .hielo-tree__check[data-checked='true']::before {
    content: '';
    inline-size: 0.55rem;
    block-size: 0.3rem;
    border: solid currentColor;
    border-width: 0 0 2px 2px;
    transform: translateY(-1px) rotate(-45deg);
  }

  .hielo-tree__check[data-checked='mixed']::before {
    content: '';
    inline-size: 0.55rem;
    border-block-start: 2px solid currentColor;
  }

  .hielo-tree__label {
    flex: 1 1 auto;
    min-width: 0;
    overflow-wrap: anywhere;
  }

  .hielo-tree__hint {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-tree__controls {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  .hielo-tree__more {
    color: var(--hielo-color-accent);
    text-decoration: underline;
    cursor: pointer;
  }

  .hielo-tree__error {
    color: var(--hielo-color-status-error);
  }

  .hielo-tree__rename {
    flex: 1 1 auto;
    min-width: 0;
    height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: inherit;
    font: inherit;
  }

  /* Spaced by the layout row classes; it stays on one line. */
  .hielo-tree__alert {
    flex-wrap: nowrap;
    margin-bottom: var(--hielo-space-3);
  }

  .hielo-expand-spacer {
    flex: none;
    width: var(--hielo-tree-indent);
  }

  .hielo-tree__row--draggable {
    user-select: none;
  }

  /* The dragged item keeps its contrast: marked, not dimmed. */
  .hielo-tree__tree :global(.hielo-tree__row[data-dragging]) {
    outline: 1px dashed var(--hielo-color-border-control);
    outline-offset: -1px;
  }

  /* Drop feedback: the drag layer marks the item under the pointer. */
  .hielo-tree__tree :global([data-drop='inside']) {
    outline: 2px solid var(--hielo-color-focus-ring);
    outline-offset: -2px;
  }

  .hielo-tree__tree :global([data-drop='before']) {
    box-shadow: inset 0 2px 0 var(--hielo-color-focus-ring);
  }

  .hielo-tree__tree :global([data-drop='after']) {
    box-shadow: inset 0 -2px 0 var(--hielo-color-focus-ring);
  }

  .hielo-tree__tree :global([data-drop='refused']) {
    outline: 1px dashed var(--hielo-color-status-error, var(--hielo-color-border));
    outline-offset: -1px;
  }

  /* The touch grip shows only where the pointer is coarse. */
  .hielo-grip {
    display: none;
    flex: none;
    align-items: center;
    justify-content: center;
    min-width: max(24px, var(--hielo-target-min));
    min-height: max(24px, var(--hielo-target-min));
    color: var(--hielo-color-text-secondary);
    touch-action: none;
    cursor: grab;
  }

  @media (pointer: coarse) {
    .hielo-grip {
      display: inline-flex;
    }
  }

  .hielo-tree__toolbar {
    flex-wrap: wrap;
    margin-bottom: var(--hielo-space-3);
  }

  /* Only a capture point for the press that opens the menu. */
  .hielo-tree__selection-menu {
    display: contents;
  }

  .hielo-tree__menu {
    flex-wrap: nowrap;
  }

  .hielo-tree__count {
    color: var(--hielo-color-text-secondary);
  }
</style>
