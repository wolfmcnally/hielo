// Inline rename and inline child creation state machine for `TreeBody`.
import type { CollectionQuery, ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';
import { tick, untrack } from 'svelte';

import type { Announcer } from '../a11y/announcer.svelte.js';
import { moveFocus } from '../a11y/focus.js';
import type { HieloMessages } from '../locale/messages.js';
import type { CollectionRow, ResourceCollection } from '../state/collection.svelte.js';
import type { EmptyState } from '../views/state-views.js';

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

// A name edit: a rename of an item, or the draft of a new child. Each is its own object, so
// a deferred step of a replaced or finished edit sees that it is no longer `editing`.
export interface EditState {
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

export type RenameEdit = EditState & {
  readonly kind: 'rename';
  readonly id: ResourceId;
};

export type CreateEdit = EditState & {
  readonly kind: 'create';
  readonly parent: ResourceId | null;
  // The parent was a leaf when the draft opened: the draft holds its branch open until a
  // collapse is asked for or the hand-off's expansion is declined.
  leaf: boolean;
  readonly query: CollectionQuery;
  readonly page: number | undefined;
  // Where the create started, for Escape in a tree with no item to return to.
  readonly origin: Element | null;
};

export type TreeEdit = RenameEdit | CreateEdit;

/** An application's text as given; a library fallback worded in the current catalogue. */
export function wording(text: string | (() => string)): string {
  return typeof text === 'function' ? text() : text;
}

export interface TreeInlineEditController {
  readonly editing: TreeEdit | undefined;
  readonly drafting: CreateEdit | undefined;
  readonly fieldOpen: boolean;
  input: HTMLInputElement | undefined;
  startRename(rowId: ResourceId): void;
  startCreate(parent?: ResourceId | null): boolean;
  cancelEdit(edit: TreeEdit, restore: boolean): void;
  retire(edit: TreeEdit, reason?: string): void;
  submitEdit(edit: TreeEdit): Promise<void>;
  attachField(field: HTMLInputElement): void;
  onFocus(event: FocusEvent & { currentTarget: HTMLInputElement }): void;
  onKeydown(event: KeyboardEvent, edit: TreeEdit): void;
  onBlur(event: FocusEvent & { currentTarget: HTMLInputElement }): void;
}

export function createTreeInlineEdit<T>(options: {
  readonly collection: ResourceCollection<T>;
  readonly announcer: Announcer;
  readonly messages: () => HieloMessages;
  readonly rename: () => TreeRename<T> | undefined;
  readonly create: () => TreeCreate | undefined;
  readonly itemLabel: (record: ResourceRecord<T>) => string;
  readonly emptyState: () => EmptyState | undefined;
  readonly anchorAt: () => number | undefined;
  readonly activeKey: () => string | undefined;
  readonly setActiveKey: (key: string | undefined) => void;
  readonly tabKey: () => string | undefined;
  readonly currentRow: (rowId: ResourceId) => CollectionRow<T> | undefined;
  readonly rowOf: (key: string | undefined) => CollectionRow<T> | undefined;
  readonly unavailable: (row: CollectionRow<T> | undefined) => string | undefined;
  readonly focusKey: (key: string | undefined, still?: () => boolean) => void;
}): TreeInlineEditController {
  let editing = $state<TreeEdit | undefined>();
  const drafting = $derived(editing?.kind === 'create' ? editing : undefined);

  // Name edits, one at a time: a rename, or the draft of a new child. One field serves both.
  let nameInput = $state<HTMLInputElement>();
  const fieldHasFocus = () => nameInput != null && document.activeElement === nameInput;
  // While an edit's field is rendered, it is the tree's one Tab stop.
  const fieldOpen = $derived(editing !== undefined && nameInput != null);
  const onBody = () => document.activeElement === null || document.activeElement === document.body;
  // Whether focus is still the edit's: in its open field, or on the body after the field went.
  const owns = (edit: TreeEdit) =>
    (editing === edit && fieldHasFocus()) || (edit.owned && onBody());

  function openEdit(edit: TreeEdit) {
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
    const row = options.currentRow(rowId);
    if (
      options.rename() === undefined ||
      options.unavailable(row) !== undefined ||
      editing?.saving === true
    ) {
      return;
    }
    openEdit({
      kind: 'rename',
      id: rowId,
      value: options.itemLabel(row!.record),
      saving: false,
      error: undefined,
      owned: false,
    });
  }

  function startCreate(parent?: ResourceId | null): boolean {
    if (options.create() === undefined || editing?.saving === true) {
      return false;
    }
    const target =
      parent === undefined ? (options.rowOf(options.activeKey())?.record.id ?? null) : parent;
    let leaf = false;
    if (target === null) {
      const empty = options.emptyState();
      if (
        (options.collection.pageIndex ?? 1) > 1 ||
        (empty !== undefined && empty !== 'none' && empty !== 'matches')
      ) {
        return false;
      }
    } else {
      const row = options.currentRow(target);
      if (row === undefined || options.unavailable(row) !== undefined) {
        return false;
      }
      leaf = !row.expandable;
      options.collection.expand(target);
    }
    openEdit({
      kind: 'create',
      parent: target,
      leaf,
      query: options.collection.query,
      page: options.collection.pageIndex,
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
  function cancelEdit(edit: TreeEdit, restore: boolean) {
    if (editing !== edit || edit.saving) {
      return;
    }
    editing = undefined;
    if (edit.kind === 'rename') {
      if (restore) {
        options.focusKey(`r:${edit.id}`);
      }
      return;
    }
    const parentKey =
      edit.parent !== null && options.currentRow(edit.parent) !== undefined
        ? `r:${edit.parent}`
        : undefined;
    const tabKey = options.tabKey();
    if (!restore) {
      if (parentKey !== undefined) {
        options.setActiveKey(parentKey);
      }
    } else if (parentKey !== undefined || tabKey !== undefined) {
      options.focusKey(parentKey ?? tabKey);
    } else if (edit.origin instanceof HTMLElement && edit.origin.isConnected) {
      const origin = edit.origin;
      void tick().then(() => moveFocus(origin));
    }
  }

  // The draft ends without its item: its anchor went, it was collapsed, or its item is not
  // shown. Focus, only while the draft had it, goes to the parent, else the tab stop.
  function retire(edit: TreeEdit, reason?: string) {
    if (editing !== edit || edit.kind !== 'create') {
      return;
    }
    const owned = owns(edit);
    editing = undefined;
    if (reason !== undefined) {
      options.announcer.announce(reason, { assertive: true });
    }
    if (owned) {
      const parentKey =
        edit.parent !== null && options.currentRow(edit.parent) !== undefined
          ? `r:${edit.parent}`
          : undefined;
      options.focusKey(parentKey ?? options.tabKey(), () => owns(edit));
    }
  }

  $effect(() => {
    const edit = drafting;
    if (edit !== undefined && options.anchorAt() === undefined) {
      untrack(() => retire(edit));
    }
  });

  // A leaf's grace lasts until its branch first really opens; from then on a collapse ends the
  // draft.
  $effect(() => {
    const edit = drafting;
    if (
      edit?.leaf === true &&
      edit.parent !== null &&
      options.currentRow(edit.parent)?.expanded === true
    ) {
      untrack(() => (edit.leaf = false));
    }
  });

  // Why an edit cannot be submitted now, before any validation.
  function editRefusal(edit: TreeEdit): string | (() => string) | undefined {
    const t = options.messages();
    if (edit.kind === 'rename') {
      const row = options.currentRow(edit.id);
      return (
        options.unavailable(row) ??
        (row === undefined ? () => options.messages().actions.unavailable : undefined)
      );
    }
    const parent = edit.parent === null ? undefined : options.currentRow(edit.parent);
    return options.anchorAt() === undefined ||
      (edit.parent !== null && options.unavailable(parent) !== undefined)
      ? t.actions.unavailable
      : undefined;
  }

  // Whether the edit may go on now: still the open edit, not saving, its handler still given
  // and its target still eligible. A rename keeps its field with the reason; a draft whose
  // place has gone ends, and an edit whose handler was taken away ends.
  function proceed(edit: TreeEdit): boolean {
    if (editing !== edit || edit.saving) {
      return false;
    }
    if ((edit.kind === 'rename' ? options.rename() : options.create()) === undefined) {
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
      options.announcer.announce(wording(blocked), { assertive: true });
    }
    return false;
  }

  // The command has created the resource and published its record: the draft gives way to the
  // item, which takes focus if the draft had it; a parent that was a leaf now opens for it.
  async function handOff(edit: CreateEdit, created: ResourceId) {
    await tick();
    const parent = edit.parent === null ? undefined : options.currentRow(edit.parent);
    if (editing === edit && parent?.expandable === true && !parent.expanded) {
      // A declined expansion is now a collapse, which ends the draft.
      edit.leaf = false;
      options.collection.expand(parent.record.id);
      await tick();
    }
    if (editing !== edit) {
      return;
    }
    const row = options.currentRow(created);
    if (row === undefined || row.stale) {
      retire(edit);
      return;
    }
    const owned = owns(edit);
    editing = undefined;
    if (owned) {
      options.focusKey(`r:${created}`, () => owns(edit));
    }
  }

  async function submitEdit(edit: TreeEdit) {
    if (!proceed(edit)) {
      return;
    }
    const value = edit.value.trim();
    const invalid =
      value === ''
        ? () => options.messages().tree.enterName
        : edit.kind === 'rename'
          ? options.rename()?.validate?.(value, options.currentRow(edit.id)!.record)
          : options.create()?.validate?.(value, edit.parent);
    // The validator is the application's code and may have changed anything: check again
    // before either outcome is used, so a replaced or ended edit says nothing.
    if (!proceed(edit)) {
      return;
    }
    if (invalid !== undefined) {
      edit.error = invalid;
      options.announcer.announce(wording(invalid), { assertive: true });
      return;
    }
    edit.saving = true;
    edit.error = undefined;
    try {
      if (edit.kind === 'rename') {
        await options.rename()!.submit(options.currentRow(edit.id)!.record, value);
        if (editing === edit) {
          const owned = owns(edit);
          editing = undefined;
          options.announcer.announce(options.messages().tree.renamed({ name: value }));
          // Focus follows the item only while the edit still had it.
          if (owned) {
            options.focusKey(`r:${edit.id}`, () => owns(edit));
          }
        }
      } else {
        const created = await options.create()!.submit(edit.parent, value);
        options.announcer.announce(options.messages().tree.created({ name: value }));
        await handOff(edit, created);
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message !== ''
          ? error.message
          : () =>
              edit.kind === 'rename'
                ? options.messages().tree.renameFailed
                : options.messages().tree.createFailed;
      options.announcer.announce(wording(message), { assertive: true });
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

  return {
    get editing() {
      return editing;
    },
    get drafting() {
      return drafting;
    },
    get fieldOpen() {
      return fieldOpen;
    },
    get input() {
      return nameInput;
    },
    set input(value: HTMLInputElement | undefined) {
      nameInput = value;
    },
    startRename,
    startCreate,
    cancelEdit,
    retire,
    submitEdit,
    attachField(field: HTMLInputElement) {
      // A field rendered again for the open edit (its branch reopened) is its field now.
      untrack(() => {
        if (editing !== undefined) editing.field = field;
      });
    },
    onFocus(event: FocusEvent & { currentTarget: HTMLInputElement }) {
      if (editing?.field === event.currentTarget) editing.owned = true;
    },
    onKeydown(event: KeyboardEvent, edit: TreeEdit) {
      if (event.key === 'Enter') {
        event.preventDefault();
        void submitEdit(edit);
      } else if (event.key === 'Escape') {
        event.preventDefault();
        cancelEdit(edit, true);
      }
    },
    onBlur(event: FocusEvent & { currentTarget: HTMLInputElement }) {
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
    },
  };
}
