# Hierarchical Tables

A `ResourceTable` with `hierarchical` shows nested resources as rows under their parents: a treegrid (ADR-006) with the treegrid keyboard model. The role is fixed when the table is created, so it never changes as data loads.

Live example: the playground page `#/files`, view Table (and `#/files/remote`).

## Rows

- The row-header column carries each row's indentation and its expansion toggle; the toggle is for the pointer only, and the arrow keys expand and collapse from the keyboard.
- Rows carry their level, position in their set, set size and, for a parent, whether it is expanded. A group that may hold more rows reports its size as unknown (`aria-setsize="-1"`).
- Local data pages its root rows; each root's open descendants follow it and take no page slot (ADR-002). Root positions count from the earlier pages.
- Remote data pages its roots as the source does. Under an open parent the table shows a row while its children load, a failure with Retry, "Show more in …" for a further page of children, or "No items in …"; Enter on a failure or "show more" row presses its button.
- Positions claim only what is known; see [ResourceTree](../tree/overview.md#data) for the rule both views share.
- Collapsing a parent while its children (or a deeper descendant's children) load cancels those loads; the nested expansion is kept and loads again when the parent reopens.
- A pointer click on a row's toggle also moves focus to that row, so the arrow keys act on it next.
- While a local search applies, every branch leading to a match is open and cannot be collapsed, and the user's own expansion applies again when the search clears.
- The table announces children loaded and failed child loads, in addition to its other messages.
- The controller's `expandAll` and `collapseAll` open and close branches in bounded steps; see [Virtualization and Large Collections](virtualization.md#expand-and-collapse-all).

The controller options gain `expanded` and `onExpansionChange`, owned or controlled like the query and selection. A consumer-owned controller passed as `collection` can drive a [ResourceTree](../tree/overview.md) as well; switching between the two keeps the query, selection and expansion.

## Rename and move

Rename a row through the editable-cell flow on the row-header column (Enter or F2 on the cell; see [Editing](editing.md)). Move is an ordinary action whose handler opens [`MoveDialog`](../tree/overview.md#moving).

## Keyboard

The table lands on a row. On a row:

| Key | Effect |
|---|---|
| Down / Up | Next / previous row; Up from the first row enters the header row |
| Right | Expands a collapsed parent; otherwise moves to the row's first cell |
| Left | Collapses an expanded parent; otherwise moves to the parent row |
| Home / End, Ctrl+Home / Ctrl+End | First / last row |
| Page Up / Page Down | Ten rows up / down |
| Space / Shift+Space | Selects the row / the range to it |
| Enter | On a failed or "show more" row, presses its button |
| Tab | Leaves the table |

In a cell the [grid map](keyboard.md#grid) applies, and Left from a row's first cell returns to the row.

## Example

The file browser's table over the same local controller as its tree:

```svelte
<ResourceTable
  label={t('local-directory', 'Local directory')}
  collection={local}
  columns={fileColumns}
  filters={fileFilters}
  hierarchical
  rearrange={localRearrange}
/>
```

The complete example is `project/apps/playground/src/files/FileBrowser.svelte`.
