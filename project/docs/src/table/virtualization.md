# Virtualization and Large Collections

A `ResourceTable` or `ResourceTree` given `virtualization` renders only the rows in and near view, inside a scrolling region of the height you choose. Everything else stays as it is: the controller, sorting, filtering, paging, selection, actions and editing work on the whole collection, and the keyboard reaches every row. Leave it off for small collections; nothing is virtualized unless you ask.

Live example: the playground page `#/scale` (a 100,000-row table, a deep and a wide tree, and a slow remote cabinet).

## Turning it on

```svelte
<ResourceTable label="Objects" {collection} {columns} virtualization={{ height: '480px' }} />
```

The option is the same for both components:

| Field | Meaning |
|---|---|
| `height` | The scrolling region's block size, a CSS length such as `480px` or `30rem` A value that could end its style declaration is ignored, as for [Header](../foundations/header.md)'s `stickyOffset`. |
| `overscan` | Rows rendered beyond each end of the visible ones (default 8) |
| `estimatedRowSize` | The row size assumed before a row is measured, in pixels (default 32); the server and the client render the same first rows from it |

Virtualization pays off when the rows shown at once are many: an unpaged local collection (a controller with no `page` in its query) or a large page. A virtualized table is fixed when it is created and uses fixed column layout, so column widths do not shift as different rows come into view; give columns widths for anything but an even split. Its region's height is `virtualization.height`; a `maxHeight` given as well is not used.

## What stays the same

- **Semantics.** A virtualized table is always a grid (or, with `hierarchical`, a treegrid), so the keyboard can reach rows that are not rendered; as in any Hielo grid, `aria-rowcount` and each row's `aria-rowindex` describe the rows shown (the loaded page of a remote source), whether or not they are rendered. A virtualized tree keeps the tree, item and group structure: an item is rendered with all its ancestors, so it always sits in its parent's group. Rows that are not rendered are absent; hidden spacers hold their height.
- **Keyboard.** Every key moves over the whole collection: in a grid, Ctrl+End reaches the last row and Page Down moves past the rendered rows; in a tree, Home, End, Page Up and Page Down, Left to a distant parent and typeahead reach items that were not rendered. A later key, or any other focus change, wins over a move still waiting for its row. When the focused row is deleted, focus goes to the row now at its place, rendering it if it is out of view.
- **Focus and work in progress.** The focused row, a row being edited or saved, a row with an action in progress, an item being renamed and the item whose actions menu is open stay rendered while they are scrolled out of view.
- **Server rendering.** The server renders the first rows that fill `height` by the estimate, plus the initial tab stop (such as a selected item further down); the client hydrates the same rows and measures afterwards.

## Body spans

Set `bodyRowSpan(record, columnId)` on a flat, local, virtualized `ResourceTable` to share a read-only data cell across consecutive rows. Return the number of rows from the origin, including the origin, in the current display order after sorting, filtering and paging. Return `undefined` or `1` for an ordinary cell. Structural rows, such as classification headers, and the end of the page limit each span. Row headers and editable columns retain independent cells.

While the window intersects a span, the table mounts the origin and every covered row in one native body group. Spans that overlap in different columns share that group. Consider the total number of rows these groups mount when choosing span sizes.

In the playground at `#/table/spanned-header`, find **Virtualized body spans** and scroll until row 32 is visible and row 24 is above the viewport. The Actual cell from row 24 extends through row 35, and the Low cells stay aligned under their own header. Focus Low 322 and press Left to reach Actual 241. Down reaches Actual 361, and Up returns to Actual 241.

## Expand and collapse all

The controller's `expandAll`, `expandSiblings` and `collapseAll` open and close branches in one step, with or without virtualization:

| Method | Effect |
|---|---|
| `expandAll({ maxRows, maxLoads })` | Opens the current page's displayed branches level by level until the next one would add more than `maxRows` rows (default 2000) or start more than `maxLoads` child listings (default 10) |
| `expandSiblings(id, limits)` | The same, for a displayed item and its siblings only, one level; nothing for an item that is not displayed |
| `collapseAll()` | Closes every branch and cancels their child loads; returns nothing |

`expandAll` and `expandSiblings` return what the step did: the branches it opened, the rows it added and the listings it started, and which limit stopped it. The limits count what is known when the step runs: rows under descendants that were already expanded, and the loading, failed, "show more" or empty row each opened branch shows. What the started listings return comes later and can add more rows. One step never opens more after they arrive; but a branch you had opened before inside a newly listed one is still open, so its own listing starts when it reappears, as it would after a single expand, and those listings are not counted in the step's result. While a local search or filter applies, all three are refused (a remote source's search is the source's own), so a branch revealed by a search never enters the stored expansion. With controlled expansion the result is a proposal the owner may apply or decline.

In a tree, `*` on an item expands its siblings with the default limits and announces when a limit stopped it. Neither component adds an Expand all button; place your own, as the playground does.

## Edge cases

- A whole-table loading, error or empty state is one row and is never windowed.
- A tree item opened at the bottom of the window renders its children as they come into view, not all at once.
- A composition of the public table primitives is not virtualized; its keyboard engines read the rendered rows as before.

## Example

The complete example is `project/apps/playground/src/scale/ScalePage.svelte`.

```svelte
<ResourceTable
  label={t('objects', 'Objects')}
  collection={flat}
  columns={flatColumns}
  {virtualization}
  stickyHeader
  stickyHeaderOffset={insetHeader ? '2.5rem' : undefined}
/>
```

```svelte
<ResourceTree
  label={t('large-tree', 'Large tree')}
  collection={nodes}
  itemLabel={name}
  {virtualization}
  {rearrange}
/>
```

```ts
  function expandAll() {
    result = nodes?.expandAll({ maxRows, maxLoads });
  }
```
