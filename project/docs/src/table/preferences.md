# Preferences and Resizing

The toolbar's Preferences button opens a dialog with the page size, the density (comfortable or compact) and the columns, each with a visibility checkbox and Move up and Move down buttons. Changes are a draft until Confirm; Cancel discards them. The page sizes offered are the table's `pageSizes` that are positive whole numbers, with the current size among them. Moving a column keeps focus on its button and announces the new position. The row-header column and non-hideable columns cannot be hidden ("Always shown").

Set `showWrapLines` to offer the Wrap lines checkbox. Built-in cell text wraps by default. Turn wrapping off to keep it on one line, with an ellipsis when the text is wider than the column. Custom cell content controls its own layout. To see it in the local playground, open the table with the `wrap-lines` query parameter.

Set `showStripedRows` to offer the Striped rows checkbox. The saved `stripedRows` preference shades alternating resource rows through the table’s row styling. Stripes are off by default. Selection keeps its own fill and its selection control. To try it in the local playground, open `/?striped-rows#/table`.

Set `showStickyColumns` to let users choose how many visible columns to freeze from each edge. Each choice shows the last column included from that edge. Counts follow the current display order and include selection and row actions when present. Hidden or unavailable columns do not count. When fewer columns are available, the leading count takes priority and at least one column is left to scroll. Saved counts override the table's authored `stickyColumns` defaults, including when the user chooses None at both edges. Try the object table playground at `/?sticky-columns#/table`.

Each column also has a drag handle, "Reorder" and the column's name. Drag it with a mouse, pen or finger to place the column before or after another; or focus it and use the keyboard: Space or Enter picks the column up, Up and Down move it, Space or Enter drops it, and Escape puts it back (without closing the dialog). Every step is announced ("Picked up Size, position 3 of 5", "Position 2 of 5", "Dropped Size at position 2 of 5"). The buttons, dragging and keyboard dragging all change the same draft, and all follow one rule that keeps a column group together (see [Sticky Regions and Grouped Headers](sticky_and_groups.md)): a grouped column moves only among its group, and any other column moves past a whole group (dropping it on a group's column places it before or after the whole group). A move that would split a group is announced as "stays with its group" and changes nothing.

Each column can also be resized: drag the handle at its header's trailing edge, or focus the handle and press Left or Right Arrow to change the width by 10 px. The handle is a focusable separator that reports the header's rendered width, minimum and maximum in pixels, kept current as layout changes; widths stay within the column's bounds. A drag belongs to the pointer that started it, and a cancelled drag drops its preview.

## Saving preferences

Preferences use the version-1 schema of `@wolfmcnally/hielo-core` (`parsePreferences` validates saved input): column order, visibility and widths, page size, density, line wrapping, row striping, sticky columns and the sort. The table reports a new snapshot through `onPreferencesChange` after Confirm, a committed resize, a sort change or a page-size change. Where it is stored is the application's choice.

Each field has one owner. Sort and page size live in the query, owned by the controller; columns, density, line wrapping, row striping and sticky columns live in the preferences, owned by the table, or by the application when it passes `preferences={{ value: () => saved }}`, in which case a change takes effect when the application passes the new value back. Changes to density, line wrapping or row striping keep the current page. Confirm proposes each part to its owner once: the columns, density, line wrapping and row striping, reported with the query's current sort and page size, and a changed page size to the query; the new size is reported once the query has it, together with the columns just proposed. When the table creates its controller, the saved sort and page size seed its first query; an application that owns the controller seeds it with `queryFromPreferences`.

## Example

```ts
function loadPreferences(): CollectionPreferences | undefined {
  try {
    const saved = localStorage.getItem(storageKey);
    const parsed = saved === null ? undefined : parsePreferences(JSON.parse(saved));
    return parsed?.ok ? parsed.value : undefined;
  } catch {
    return undefined;
  }
}
```

The complete example is `project/apps/playground/src/table/TableShowcase.svelte`.

## TablePreferences

See [TablePreferences](table_preferences.md) to add the dialog to a custom toolbar.
