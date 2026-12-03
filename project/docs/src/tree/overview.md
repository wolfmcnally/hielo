# ResourceTree

A dedicated tree of resources: the WAI-ARIA [tree view pattern](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/) with levels, positions and expanded states, focus distinct from selection, keyboard navigation with typeahead, lazily loaded children, per-item actions, inline rename and a keyboard way to move resources. It is not a table with its other columns hidden: it shares the collection controller with `ResourceTable`, so one controller can drive both, and owns its own presentation and keyboard model (ADR-006).

<!-- hielo:component ResourceTree -->

<!-- hielo:graph begin one-hop ResourceTree -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ResourceTree">
<div class="cg-viewport" aria-label="ResourceTree: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="ResourceTree: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ResourceTree-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTree" data-to="MoveDialog" d="M347,70 L262.3,146" marker-end="url(#cg-arrow-one-hop-ResourceTree-wide)"/><path class="cg-edge" data-from="ResourceTree" data-to="TreeBody" d="M393.8,70 L478.5,146" marker-end="url(#cg-arrow-one-hop-ResourceTree-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ResourceTree" data-users="" data-uses="MoveDialog TreeBody" role="img" aria-label="This component: ResourceTree, public component, implemented"><rect class="cg-box" x="285.4" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="297.4" cy="39" r="4"/><text class="cg-name" x="370.4" y="57"><tspan x="370.4">ResourceTree</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="MoveDialog" data-users="ResourceTable ResourceTree" data-uses="Button Dialog TreeBody" href="move_dialog.md" aria-label="MoveDialog, public component, implemented"><rect class="cg-box" x="153.9" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="165.9" cy="157" r="4"/><text class="cg-name" x="238.9" y="175"><tspan x="238.9">MoveDialog</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="TreeBody" data-users="MoveDialog ResourceTree" data-uses="Button CollectionEmptyState ErrorState ExpandToggle Icon LiveRegion Menu Skeleton Spinner StatusIndicator" href="../architecture/internal_components.md#treebody" aria-label="TreeBody, internal component, implemented"><rect class="cg-box" x="416.9" y="146" width="170" height="42"/><rect class="cg-inner" x="419.9" y="149" width="164" height="36"/><circle class="cg-glyph" cx="428.9" cy="157" r="4"/><text class="cg-name" x="501.9" y="175"><tspan x="501.9">TreeBody</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 232" width="272" height="232" role="group" aria-label="ResourceTree: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ResourceTree-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ResourceTree" data-to="MoveDialog" d="M152.6,90 L193.4,166" marker-end="url(#cg-arrow-one-hop-ResourceTree-narrow)"/><path class="cg-edge" data-from="ResourceTree" data-to="TreeBody" d="M119.4,90 L78.6,166" marker-end="url(#cg-arrow-one-hop-ResourceTree-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ResourceTree" data-users="" data-uses="MoveDialog TreeBody" role="img" aria-label="This component: ResourceTree, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Resource</tspan><tspan x="136" dy="20">Tree</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="MoveDialog" data-users="ResourceTable ResourceTree" data-uses="Button Dialog TreeBody" href="move_dialog.md" aria-label="MoveDialog, public component, implemented"><rect class="cg-box" x="164" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="177" r="4"/><text class="cg-name" x="210" y="195"><tspan x="210">Move</tspan><tspan x="210" dy="20">Dialog</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="TreeBody" data-users="MoveDialog ResourceTree" data-uses="Button CollectionEmptyState ErrorState ExpandToggle Icon LiveRegion Menu Skeleton Spinner StatusIndicator" href="../architecture/internal_components.md#treebody" aria-label="TreeBody, internal component, implemented"><rect class="cg-box" x="16" y="166" width="92" height="62"/><rect class="cg-inner" x="19" y="169" width="86" height="56"/><circle class="cg-glyph" cx="28" cy="177" r="4"/><text class="cg-name" x="62" y="195"><tspan x="62">TreeBody</tspan></text></a></g></svg>
</div>
<figcaption>ResourceTree, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [MoveDialog](move_dialog.md), [TreeBody](../architecture/internal_components.md#treebody).
<!-- hielo:graph end -->

Live example: the playground page `#/files` (and `#/files/remote`), and `#/files/selection` for actions on the selection; start the playground with `./bin/pnpm run dev`.

## Import

```ts
import { ResourceTree, MoveDialog, type ResourceTreeProps, type TreeRename } from '@wolfmcnally/hielo';
```

## Data

A tree takes exactly one of:

- `records` with `access` (how search and filters read a value) and optional `sortColumns`, for complete local data;
- `source`, a `ResourceSource` whose `loadChildren` lists a parent's children on expansion;
- `collection`, a consumer-owned controller from `createResourceCollection`, which another view, such as a hierarchical `ResourceTable`, can share.

With `records` or `source` the tree creates its controller once and takes the controller options (`selection`, `query`, `selected`, `expanded` and their change callbacks). Search, filters, counts and root pages are not part of the tree: compose the public `TextFilter`, `PropertyFilter` and `Pagination` over the same controller and show the controller's counts, as the example does. A local filter, like a local search, keeps each match's ancestors as context and opens the branches that lead to matches; the counts are of matches only. The file browser's tree filters by Type (a file's extension, or folder) and Size.

A local record is expandable when other records name it as their parent; a record with no children is a leaf whatever its `hasChildren` says. A remote record is expandable when the source can load children (`loadChildren`) and the record does not say `hasChildren: false`.

Positions are honest about what is known: local roots count from the earlier pages out of the root count; remote roots claim a total only when the shown page is the only page, and otherwise report the size as unknown, with a cursor page counting from its own first root.

## Items

| Prop | Meaning |
|---|---|
| `label` | The tree's accessible name. |
| `itemLabel` | An item's name: its visible label, its accessible name and what typeahead matches. Names may repeat; nothing keys on them. |
| `icon` | A snippet before the name, such as an icon; keep it decorative (`aria-hidden`). |
| `detail` | A snippet after the name, such as a size or badges; it is read after the name. |
| `controls` | A snippet for inline buttons, links or fields on an available item. Give each control an accessible name. |
| `itemDisabledReason` | Why a disabled item cannot be selected, renamed, activated, rearranged or acted on. The reason is shown and read as part of the item's name. The item stays reachable and expandable, and is not marked `aria-disabled`, which would disable its children too. A tree that creates its own controller disables each item that has a reason. With a supplied `collection`, the controller's `isDisabled` decides which items are disabled, as it does for [the table](../table/selection.md) and the cards, and the reason only explains them. |
| `onActivate` | Enter on an available item, or a mouse or pen double-click. For touch activation, provide an explicit control. |
| `empty`, `error` | Snippets for an empty tree and for a failed first load (the second gets the error and a retry function). |

While children load, the parent shows a "Loading …" item; a failed load shows "Couldn't load …, retry", which Enter or a click retries; a parent whose children continue on another page shows "Show more in …", which Enter or a click loads; a parent that turned out empty shows "No items in …". These items sit in the parent's group with their own positions, and a group that may hold more items reports its size as unknown (`aria-setsize="-1"`).

## Authoring a richer row

Compose a decorative leading icon with a status and secondary metadata in `detail`. Use phrasing elements such as `span` and `strong` inside the detail snippet because its host is a `span`. Put buttons, links and fields in `controls` so the row remains the Tab stop and Shift+F2 enters its controls. The item’s accessible name includes the detail’s readable text after `itemLabel`. Typeahead uses `itemLabel` alone. Hide decorative content from assistive technology with `aria-hidden="true"`.

These are the presentation snippets from the playground. Pass them as `icon={rowIcon}` and `detail={rowDetail}` with the tree’s existing `itemLabel` and optional `controls`. The example uses a two-line CSS grid inside the detail snippet. With virtualization enabled, the tree measures the complete row and keeps its ancestors and focused item mounted as needed.

```svelte
{#snippet rowIcon(row: CollectionRow<Item>)}
  <span aria-hidden="true">{row.depth === 0 ? '▸' : '▤'}</span>
{/snippet}

{#snippet rowDetail(row: CollectionRow<Item>)}
  {#if row.record.value.detail}
    <span class="row-details">
      <strong>{row.record.value.detail.status}</strong>
      <span>{row.record.value.detail.revision}</span>
    </span>
  {/if}
{/snippet}
```

The complete example is `project/apps/playground/src/files/TreeInlineExample.svelte`.

Open `/?rich&virtual#/files/inline-controls`. Press Right twice from Folder to reach Guide and see its Queued status and revision. Press Shift+F2 to reach Mark Guide and Tab to reach its note field. Escape returns to Guide. Type `z` from the row to focus Zulu beyond the current window.

## Branch appearance

`branchConnectors` draws guides from parents to their visible children. It leaves the indentation and row size in place and mirrors the guides with the inline direction.

Use `disclosureGlyph` to draw a different glyph inside each expandable item's disclosure button. The snippet receives the expanded state. Keep its content decorative and free of interactive controls. The tree item keeps its accessible name and expanded state, and the tree's keyboard commands still apply. Omit the snippet for the direction-aware chevron.

```svelte
<ResourceTree {label} {records} {access} {itemLabel} branchConnectors>
  {#snippet disclosureGlyph(expanded)}
    <span>{expanded ? '−' : '+'}</span>
  {/snippet}
</ResourceTree>
```

Try it in the playground at `/?connectors#/files/inline-controls`. Open Folder, then Guide, to see two levels of guides and both glyphs.

## Whole-tree states

The tree shows the table's states, in the same words (see [Data States](../table/data_states.md)):

- **Loading**: until the first roots arrive, placeholder lines stand in for items, one per root of the page (at most five; five without pages), marked busy and named "Loading" for assistive technology. They pulse unless the reader prefers reduced motion.
- **Failed**: a failed first load shows its error and Retry; a failed refresh keeps the items and shows a short alert with Retry.
- **No items**: an empty, unfiltered tree.
- **No matches**: search or filters leave nothing; Clear filters removes them and returns to the first page.
- **An empty later page** (a source without counts whose next page was empty) says so and offers the previous page, keeping the search.

The `empty` and `error` snippets replace the default views.

## Selection

Selection follows the controller's policy (ADR-003). Space selects the focused item (or toggles it in multiple selection), Shift+Space selects the range to it in display order, and a click does the same as Space (Shift+click as Shift+Space). Moving focus never changes the selection, and expanding never selects. In multiple selection the tree is `aria-multiselectable`, and the tree announces the selected count.

### Touch selection

The tree uses its selection policy for touch. Tap an item label to toggle it in multiple selection, select it in single selection, or focus it when selection is off. Touch taps leave activation to an explicit action. The disclosure toggles expansion, and with `rearrange` the grip starts a drag. Tapping the grip leaves selection alone. Swipe on the row body to scroll.

For example, place an Open button in the existing `controls` snippet and call the same application handler from `onActivate` and the button. The tree offers the control on available items; the control handles its own tap, leaving selection alone. Open `/?touch#/files/inline-controls` in the playground. Expand Folder with its disclosure, tap Guide's label twice to select and then clear it, and tap Open on that row. The output shows Guide as the opened item. In `#/files` with a coarse pointer, expand docs and drag notes by its grip onto archive, then open archive to see notes inside it.

The touch scenarios use Chromium's simulated phone input. Physical touch devices, hybrid hardware, and touch behavior in other browser engines require separate qualification.

## Actions, rename and create

`actions` and `onAction` take the same `ResourceAction` definitions and handler as `ResourceTable` (see [Actions](../table/actions.md)), descriptions included. A tree offers them in two menus above it.

**The item menu** acts on one item: actions placed `'row'` or `'both'` (the default), each invoked with `scope: 'row'` and that item alone, plus Rename and the built-in Move…, Move up and Move down. It acts on the item that was active when it opened, even when that item is part of a selection. Its trigger is the explicit way in, and Shift+F10, the context-menu key and a right click on an item open it too. If that item disappears, becomes unavailable or has an action pending, its actions are refused rather than applied to another item. Focus returns to the item when the menu closes. On touch, a long press on an item opens the menu the same way. A tree whose actions are all bulk-only, with no rename and no `rearrange`, has no item menu and leaves the browser's context menu alone.

**The selection menu** acts on every selected item, wherever focus is. It appears in multiple selection when an action is placed `'both'` or `'bulk'`, or with `rearrange`, beside the selected count ("2 selected"). Its visible label is Actions, and it is named "Actions for 2 selected". Each action receives the event `ResourceTable`'s bulk menu sends: `scope: 'selection'`, every selected id (across pages and closed branches), the loaded `records` among them, and `complete`, which is `false` when some selected resource is not loaded. With `rearrange`, it offers Move… for the selection (see [Moving](#moving)). With nothing selected its trigger is unavailable, with the reason "Select resources first". From the keyboard, Shift+Tab from the tree reaches the item menu's trigger and then the selection menu's; Enter, Space or Down Arrow opens it.

In the ResourceTree preview above, choose **Actions on the selection**. Select Reports and Archive, then open the selection menu and choose Share. Focus Archive and use Shift+F10 to open its item menu. Choose Share there and compare the two callback results.

The selection menu acts on the selection as it was when the menu opened. If the selection changes while the menu is open (another item replaces one, or the application clears it), every item becomes unavailable with the reason "The selection changed; open the menu again", even if the selection is then put back; nothing is invoked, and Escape closes the menu and returns to its trigger so it can be opened on the current selection. While an action or a move started from the selection menu is pending, the menu is unavailable ("An action is in progress").

`rename` (a `TreeRename`, with `validate` and `submit` as a column's edit has) adds a Rename item to the menu and F2 on an item, both refused for an unavailable item or one with an action pending. The name becomes a text field, which holds focus while the edit lasts; Enter validates and awaits `submit`, during which the field is read-only; a rejection keeps the field open with its message. Escape cancels and returns to the item; moving focus elsewhere (Tab, or a click) cancels and leaves focus where it went. A save that settles after focus has left does not pull focus back. One item is renamed at a time.

`create` (a `TreeCreate`, with `validate` and `submit`) lets the application add a child in place. It starts a create by calling the tree's `startCreate(parent)` (through `bind:this`) from its own toolbar button or action: `parent` is an item's id, `null` for the top level, or omitted for the last focused item (the top level when there is none). It returns `false` when it cannot open: without `create`, for an item not shown or unavailable, for the top level while it is not shown or is past its first page, or while another name is being saved. An open rename or create is replaced. The draft is a text field in a row of its own, first among the parent's children (the parent opens to show it, and a parent with no children shows it as its only child), or first at the top level; an empty tree shows it in place of its empty state. Enter checks the name (an empty name, or `validate`'s message, keeps the field with its message and calls nothing) and calls `submit(parent, name)` exactly once, for the parent chosen when the draft opened, whatever selection or focus does meanwhile; further Enters wait. The field stays, read-only with the submitted name, until `submit` settles.

`submit` runs the application's own command and resolves with the new resource's id, which the application owns along with any Undo. **Publish the new record before `submit` resolves** (add the local record, or refresh the remote listing): the tree then replaces the draft with the item, and focus moves to it if focus was still in the draft. A parent that had no children opens for its first one. If no shown item has that id, the draft ends instead. A rejection keeps the field editable with its message, for another try. Escape cancels and returns to the parent, the tree, or, in a tree with no other item, the control that started the create; moving focus elsewhere cancels and leaves focus where it went. The draft also ends, without cancelling the command, when its place goes: its parent is collapsed or removed (a parent that had no children keeps the draft until its branch first opens), the query or page changes, or the top level is replaced by loading, a failure or another page. While a draft or a rename is open, its field is the tree's one tab stop.

## Checking a local hierarchy

For a tree whose complete hierarchy is supplied as `records`, pass `checkable={{ checked, onChange }}`. Both the checked set and changes proposed by `onChange` contain leaf IDs. The application owns the set and can accept a proposal by replacing it. Checking takes the place of ordinary row selection and its selection menu. The tree keeps its normal arrow keys, typeahead and one tab stop. Space or clicking the row toggles its check. The disclosure only expands or collapses a branch.

Checking an unchecked or mixed branch checks all its enabled descendant leaves. Checking a fully checked branch clears them. A branch is mixed when some but fewer than all of those leaves are checked. Search, collapse and virtualization affect what is shown, while the cascade always uses the complete supplied records. Disabled items and empty branches have no check control. An enabled ancestor includes enabled leaves below a disabled intermediate branch. An item marked `hasChildren: true` with no supplied children counts as an empty branch. Invalid checked IDs, including branch IDs and disabled leaves, are ignored and omitted from the next proposed set. Use a complete, valid local hierarchy. Remote sources and consumer-owned collection controllers do not support check mode.

In the playground, open `#/files/checks`. Reports starts mixed. Search for Weekly, then press Space on Reports to check both Weekly and the hidden Annual leaf. Clear the search and expand Reports and Archive to inspect both checked leaves and the unavailable Draft.

## Moving

With `rearrange`, the tree moves resources by dragging and offers a built-in Move… (and, with `reorder`, Move up and Move down) in each item's actions; see [Rearranging](rearranging.md). The built-in Move… opens `MoveDialog` for you.

Each path moves its own resources. The item menu's Move…, Move up and Move down move the item they were opened for. The selection menu's Move… moves the selection, leaving out any selected resource inside another selected one (moving the ancestor moves it); the dialog refuses each moved resource as a destination, and the move reaches `onMove` once, with every resource. If a selected resource is not loaded, its place in the hierarchy cannot be checked, so the selection's Move… is unavailable ("Not every selected item is loaded") rather than moving only the loaded ones; a resource kept only from an earlier search or filter counts as not loaded, and the dialog checks again when it commits. A selected resource inside a closed folder moves with the rest. A drag keeps to what is shown: a selected resource closed out of view during a drag refuses the drop. A drag moves the dragged item's selection when the dragged item is selected, else the dragged item alone.

`MoveDialog` is also available on its own, as the keyboard (and pointer) way to move resources under another parent from an application's own action. Hielo validates the hierarchy; the application performs the move.

See [MoveDialog](move_dialog.md) for its props and destination rules.

## Keyboard

| Key | Effect |
|---|---|
| Down / Up | Next / previous visible item |
| Right | Opens a closed parent; on an open parent, moves to its first child |
| Left | Closes an open parent; otherwise moves to the parent |
| Home / End | First / last visible item |
| Page Up / Page Down | Ten visible items up / down |
| A printable character | The next item whose name starts with what was typed; repeating a letter cycles |
| Enter | Activates the item (`onActivate`); on a failed or "show more" item, retries or loads more; a loading item has no action |
| Space / Shift+Space | Selects the item / the range to it. In check mode, Space toggles the check and Shift+Space has no action |
| `*` | Expands the item's siblings, one level, within the limits of `expandSiblings`; announces when a limit stopped it |
| F2 | Renames the item |
| Enter / Escape in a name field | Submits / cancels the rename or create |
| Shift+F2 | Focuses the first available inline control on the item |
| Shift+F10, context-menu key | Opens the item menu for the item |
| Tab | Leaves the tree; the tree is one tab stop, on the last focused item (at first the first selected visible item, else the first item), or on the open rename or create field |

Arrows, Home, End and typeahead follow the WAI-ARIA tree view pattern. Enter, Space selection, F2 rename and the Actions shortcuts are Hielo's choices. Cloudscape's tree view moves focus into an item's own controls with Left and Right and has no typeahead. Hielo keeps the arrows for tree navigation (see the [inspiration map](../architecture/cloudscape_inspiration.md)).

Use Tab and Shift+Tab between inline controls. Tab from the last control leaves the tree. Shift+Tab from the first control and Escape return to its item. While a control has focus, its other keys work as usual. Clicking an inline control does not select or activate the item.

If the application hides a focused inline control by changing its class or inline style, focus returns to its item. The item advertises Shift+F2 while at least one inline control is available. In the playground at `#/files/inline-controls`, use Shift+F2 on Item 0 and activate Mark Item 0 to see its controls pause. Use the Pause controls for Item 0 toggle to show them again.

### Controls in a virtualized branch

Scrolling keeps the item that owns focus mounted, along with its ancestors. If your application collapses its branch while a child control has focus, focus returns to the tree item at the removed item's former position, or the last displayed item if that position is past the end. If focus has already moved outside the tree, it stays there. Keep values that should survive row removal in application state keyed by resource ID.

The playground uses controlled expansion for this example. This is the expansion state and handler from `TreeInlineExample.svelte`:

```ts
  let expanded = $state<ReadonlySet<ResourceId>>(new Set());
  function setExpansion(next: ReadonlySet<ResourceId>) {
    expanded = next;
  }
  function collapseFolder() {
    setExpansion(new Set([...expanded].filter((id) => id !== 'folder')));
  }
```

These are the two expansion props on the example's `ResourceTree`. The `recycle` option enables this walkthrough.

```svelte
  expanded={recycle ? { value: () => expanded } : undefined}
  onExpansionChange={recycle ? setExpansion : undefined}
```

This button appears inside the example's `controls(row)` snippet for Guide.

```svelte
    {#if recycle && row.record.id === 'guide'}
      <button type="button" onclick={collapseFolder}>
        {fillCopy(t('collapse-name', 'Collapse {name}'), { name: 'Folder' })}
      </button>
    {/if}
```

Open `/?virtual&recycle#/files/inline-controls`. From Folder, press Right twice to reach Guide. Press Shift+F2, then Tab to reach its note. Scroll down inside the tree so Guide leaves the viewport. The note keeps focus. Press Escape to return to Guide. Press Shift+F2 again, then Tab twice and Enter to activate Collapse Folder. Guide disappears and focus moves to Item 0. Press Home and Right twice to reopen Folder and return to Guide. Press Shift+F2 and Tab twice to reach Collapse Folder again. Press Tab once more to reach the external Collapse all button, then press Space. Focus stays on Collapse all and Shift+Tab returns to Item 0.

## Large trees

With `virtualization`, the tree renders only the items in and near view, each with its ancestors, and every key above still reaches every displayed item. See [Virtualization and Large Collections](../table/virtualization.md), which also covers `expandAll` and `collapseAll`.

## Announcements

The tree has its own live regions: children loaded ("12 items loaded in docs"), a failed load (assertively), the selected count, and rename, create and action outcomes ("Created drafts"; a failure assertively). One interaction gives one message.

## Edge cases

- The Actions menu sits outside the tree. An item's name comes from its label, detail and any reason. While an item is renamed, its text field is the one control inside it; a create's draft is a row whose one control is its field. The draft is not a resource: selection, actions, typeahead and drag pass it by, and the items after it in its group move one position down.
- Entry keys are kept apart from resource ids, so a resource id may be any string, including one that looks like a state item's.
- While a local search applies, every branch leading to a match is open and cannot be closed; the user's own expansion is kept and applies again when the search clears (ADR-002).
- Collapsing a parent while its children load cancels that load; expanding again starts it afresh.
- Remote data has no search-derived expansion; the source decides what it searches (ADR-004).

## Manual check

With a screen reader (VoiceOver with Safari, or NVDA with Firefox), on `#/files`:

1. Tab to the tree; hear "Local directory, tree", the first item, its level and position.
2. Expand `docs` with Right; hear "expanded"; move to `guides` and hear level 2.
3. Type `r`; hear `readme.md` and its size.
4. Select with Space; hear the count.
5. Rename `notes` to `guides` with F2; hear the rejection; rename it to `journal`.
6. On `guides`, expand it, then open the Actions menu with Shift+F10 and choose Move…; in the dialog, expand `docs` and `guides` and hear that `guides` is refused ("Being moved") and `advanced`, inside it, too; move `guides` under `archive`.
7. On `#/files/remote`, fail `notes/` and expand it; hear the failure; retry with Enter.
8. Back on `#/files`, on `package.json`, open the Actions menu and choose Move up; hear "Moved package.json to position 3 of 5" and stay on it. Choose Move… on `notes` (inside `docs`), move it into `archive`, and hear focus land on `notes` at level 3.
9. On `#/files/create`, focus `notes`, choose New folder and hear "New item in notes"; press Enter on an empty name and hear "Enter a name"; enter `drafts` and hear "Created drafts" and land on it at level 2.
10. On `#/files/selection`, select Alpha and Beta, move to Gamma, and Shift+Tab twice; hear "Actions for 2 selected". Open it, choose Share, and see the callback list name Alpha and Beta. Open the item menu on Gamma with Shift+F10 and hear that it acts on Gamma.

## Example

A tree over a consumer-owned local controller, with the host's own search and pages, excerpted from the playground and checked against it by the test suite:

```svelte
<ResourceTree
  label={t('local-directory', 'Local directory')}
  collection={local}
  itemLabel={fileName}
  rename={localRename}
  rearrange={localRearrange}
>
  {#snippet icon(row)}
    <span class="file-kind" aria-hidden="true">
      {row.record.value.kind === 'directory' ? '📁' : '📄'}
    </span>
  {/snippet}
  {#snippet detail(row)}
    {#if row.record.value.size !== undefined}
      <Box as="span" margin={{ inlineStart: 3 }} color="secondary">
        {sizeText(row.record.value.size)}
      </Box>
    {/if}
  {/snippet}
</ResourceTree>
<Pagination
  collection={local}
  label={t('local-directory-pages', 'Local directory pages')}
/>
```

The remote cabinet, whose moves copy and delete objects after a confirmation, keeps its own Move action and opens the dialog over the loaded records itself:

```svelte
<MoveDialog
  bind:open={moveOpen}
  label={t('move', 'Move')}
  records={remote.loadedRecords()}
  ids={moving?.ids ?? []}
  itemLabel={entryName}
  isDestination={(record) => record.value.kind === 'prefix'}
  canMove={remoteCanMove}
  onMove={(ids, target) => void moveRemote(ids, target)}
  onDismiss={() => closeMove('cancelled')}
/>
```

The complete example is `project/apps/playground/src/files/FileBrowser.svelte`.
