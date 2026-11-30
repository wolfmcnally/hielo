# Actions

Actions are domain-defined descriptors. Hielo renders them and reports what the user chose; the application authorizes, confirms and performs them.

## `ResourceAction<T>`

| Field | Type | Meaning |
|---|---|---|
| `id`, `label` | `string` | Identity and menu text. |
| `description` | `string` | Secondary text in the menu. |
| `placement` | `'row' \| 'bulk' \| 'both'` | Where it is offered; both by default. |
| `isEligible` | `(event) => true \| string` | `true`, or the reason it is unavailable, shown in the menu. |

Row actions open from an "Actions" menu in each row, named for the row ("Actions for q3.csv"). Without an `onAction` handler nothing performs an action, so every item is unavailable ("Not available"). Bulk actions open from the toolbar's "Actions" menu, which is unavailable, with its reason, while nothing eligible is selected. A [disabled row](selection.md) lists every row action as unavailable with the row's reason, before any `isEligible` is asked; use `isEligible` for an action that does not apply to an otherwise available row.

Right-click ordinary row content to open that row's Actions menu. In a grid or treegrid, focus a row or cell and press Shift+F10 or the Context Menu key. In a native table, the same keys work from a focused row control that supports row context actions, such as the row's Actions button. Opening the menu preserves the current selection and does not invoke row activation. Escape returns focus to the invoking row's previously focused element, or to its Actions button if the row had no focused element.

Try this in the playground at `/?row-activation=on#/table`. Select report-001.csv, then right-click export-002.json. Escape closes the menu and leaves the selection on report-001.csv. Turn on **Editable names** to use grid navigation, focus an ordinary cell of export-002.json, and repeat with Shift+F10. Choose **Download** to see export-002.json in **Last action** while **Row activations** stays at zero.

## `onAction`

`onAction(event)` receives an `ActionEvent`, an immutable snapshot taken when the user chose the action:

- `action`, `scope` (`'row'` or `'selection'`);
- `ids`: every target id; a bulk action gets every selected id, across pages;
- `records`: those of them the controller holds (every local record; for a remote source, those loaded), with `complete: false` when some are not;
- `query` and `kind` (local or remote).

Return nothing for an immediate action, or a promise. While it is pending, its row or the toolbar shows "Download in progress" and the same target cannot run another action; the snapshot keeps its targets even if the selection changes. It holds the record objects as they were at invocation: Hielo treats records as immutable, so an application that changes a resource replaces its record rather than mutating it, and a pending handler keeps seeing what the user acted on. Resolve with `'cancelled'` when the user declined a confirmation; reject with an `Error` to show and announce its message against that target.

## Example

A bulk selection can span pages, and `records` holds only the loaded ones, so a rule about every selected resource must check `complete` before trusting them:

```ts
]);
const actions: ResourceAction<StoredObject>[] = $derived([
  { id: 'download', label: t('download', 'Download') },
  {
    id: 'deep-freeze',
    label: t('deep-freeze', 'Deep-freeze'),
    // Only a complete snapshot can show that every selected reading is already deep-frozen.
    isEligible: (event) =>
      event.complete &&
      event.records.length > 0 &&
      event.records.every((r) => r.value.readingState === 'DEEP_FROZEN')
        ? t('already-frozen', 'Already deep-frozen')
        : true,
  },
  { id: 'delete', label: t('delete', 'Delete') },
]);
```

The complete example is `project/apps/playground/src/table/TableShowcase.svelte`.

Hielo never guesses the impact of an action. Confirm destructive actions with a `Dialog`, and give it `returnFocus={() => table?.focusTarget()}` so focus lands in the table when the deleted row is gone.

## Confirming a remote group action

A table can opt in with an action `{ key, label }` inside its `remoteGroup` configuration when the source supports atomic group execution. After a complete, nonempty preview, the action opens a confirmation naming the group and listing the exact IDs. The table that opens it owns the confirmation, even when several views share the collection.

Confirm spends that preview and sends one group request. The provider checks permission, snapshot, and membership in the same operation as applying the action. A changed group or a failed pre-dispatch check can require a new preview. An unknown outcome keeps group execution blocked in that controller while the outcome is unresolved. The UI leaves the result visible when the selected group is cleared. Existing concrete row and bulk actions keep their own scope. Hielo never calls the source's optional `revalidateGroupAction`. That hook serves an application that wants a read-only recheck of its own, through `revalidateGroupAction` from `@wolfmcnally/hielo-core`, for example before a review step it adds; the built-in confirmation relies on the atomic check in `executeGroupAction`.

### Recovering an unknown outcome

Before dispatch, retain an operation ID and the confirmed request outside the controller so a replacement can recover the same operation. The provider binds that ID to the authorized actor, action, group, filter and search scope, snapshot revision, exclusions, and exact target IDs. Its journal records the effect and receipt together. That lets a provider return the stored receipt for a repeated delivery of the same operation without applying the action again.

If the reply is lost, look up that exact operation with the original confirmation details. A missing receipt or one for a different actor, revision, target set, or operation leaves the outcome unresolved. A recorded applied result settles the attempt. A definitive no-effect result, such as an expired snapshot, lets the user start again with a fresh preview and confirmation under a new operation ID.

The operation ID and journal lookup belong to the application and provider. Hielo sends the confirmed request and checks the returned snapshot and target IDs. The core tests and the playground's **Remote group example** (`/#/table/remote-group`) share a simulated provider journal. It keeps receipts in memory when you replace the table controller. Leaving or reloading the example clears it.

Select all in **Report group**, preview the targets, turn on **Lose group action reply**, and confirm **Record group targets** for A, B, and C. The table reports an unknown outcome and the simulated provider shows one recorded effect. Choose **Replace table controller**, then try **Look up group action receipt** with an exact authorized request. The receipt confirms the original effect and the table offers no second dispatch. Try a missing operation, different target IDs, an unauthorized actor, or no lookup capability to see the action stay blocked.

To see a definitive no-effect receipt, reload the example, turn on **Change group action members** as well as **Lose group action reply**, then preview and confirm. The provider records no effect. Replace the controller and look up the exact receipt. Turn off both switches, start a new preview, and confirm again to apply the action.

A production provider owns authentication, transaction isolation, crash recovery, and durability across provider restarts.
