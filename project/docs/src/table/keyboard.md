# Keyboard and Accessibility

## Native table

A read-only table is a native `<table>` with a caption, column headers and a row header per row. Its controls (sort buttons, resize handles, selection, row menus) are reached by ordinary Tab order.

## Grid

A table with an editable column, with `keyboardNavigation`, or with `virtualization`, is an ARIA grid with a single tab stop. Row and column counts and positions describe the shown page, a loading, error or empty row included, and a grid with multiple selection is marked multiselectable. A cell's controls are its natively focusable elements and any element with a non-negative `tabindex`; an element given a negative `tabindex`, or hidden, is never a tab stop. When a table stops being a grid, every control gets its own tab order back.

| Key | In a cell | Inside a cell's content |
|---|---|---|
| Arrow keys | Move one cell; no wrap | Belong to the control (text, resize, menus) |
| Home / End | First / last cell of the row | Belong to the control |
| Ctrl+Home / Ctrl+End | First / last cell of the table | Belong to the control |
| Page Up / Page Down | Ten rows up / down | Belong to the control |
| Enter or F2 | Into the cell's controls, or start editing | |
| Tab / Shift+Tab | Leave the grid | Next / previous control in the cell, wrapping; from an open menu, Tab closes it and moves to the control after its trigger, Shift+Tab returns to the trigger |
| Escape | | Back to the cell (an open menu closes first) |

The active cell is remembered by row and column identity: it survives sorting, hiding and reordering columns, and when its row goes it falls back to where that row was last seen. In a virtualized grid the keys move over every row, rendered or not ([Virtualization](virtualization.md)). Focus is restored only while the grid had it and its focused element was removed; a user who moved to the toolbar, or blurred the grid, keeps their place.

In a composed grid with a complete table body, a native `rowspan` covers the same logical columns in each row it spans. Arrow keys can reach the spanning cell from those coordinates, and Down skips its remaining rows when leaving it. Each `tbody` is its own row group. A composed body with spacer rows or gaps in its logical row indices uses ordinary row-by-row navigation. A virtualized `ResourceTable` with [body spans](virtualization.md#body-spans) keeps the full native row group for a span, so the same arrow keys work when the span begins above the viewport.

In the [TableRoot preview](table_root.md), choose **Keyboard spans**. Press Down from Account to reach US East, skipping the header row that Account spans. From the US West row’s Forecast value (140), press Left to reach the Actual value (100) shared by both rows.

## Treegrid

A `hierarchical` table is an ARIA treegrid: rows and cells are both focus targets, and the table lands on a row. On a row, Down and Up move between rows (Up from the first row enters the header), Right expands a collapsed parent or else enters the row's first cell, Left collapses an expanded parent or else moves to the parent row, Home, End, Ctrl+Home and Ctrl+End go to the first and last row, Page Up and Page Down move ten rows, Space and Shift+Space select, and Enter on a failed or "show more" row presses its button. In a cell the grid map above applies, and Left from a row's first cell returns to the row. See [Hierarchical Tables](hierarchy.md).

With `rearrange`, each row's actions add Move… (a dialog to choose the new parent) and, with `reorder`, Move up and Move down, so every move a drag can make has a keyboard path ([Rearranging](../tree/rearranging.md)). With grouped column headers, the group row is a header row the arrow keys reach; moving down from a group header returns to the column you came up from. With sticky columns or a sticky header, a cell that receives focus is scrolled clear of them.

In the Preferences dialog, a column's drag handle takes keyboard dragging: Space or Enter picks the column up and drops it, Up and Down move it, Escape puts it back ([Preferences](preferences.md)).

## Property filter

The filter's text box keeps focus while its list is open; the list's active option is announced as it changes.

| Key | Action |
|---|---|
| Down, Up | Open the list, then move through its options. |
| Enter | Choose the active option, or commit the typed phrase as a token. |
| Escape | Close the list; with it closed, clear the typed text. |
| Tab | Close the list and move on. |

Each token is a button that opens its edit form (Escape cancels and returns to the token); its remove button follows it, and the join before it is a select.

## Safari

On macOS, Safari's Tab key moves only between text fields and elements with a `tabindex`, unless "Press Tab to highlight each item" is turned on in Safari's settings or keyboard navigation is turned on in the system; Option+Tab reaches every control either way. Hielo does not change its tab stops for Safari. With plain Tab, Safari still reaches the search box, a table's scroll region when it overflows, a grid's single tab stop and a tree's active item, and inside a grid Hielo's own Tab handling moves between a cell's controls; it passes over the sort buttons, resize handles, selection checkboxes and row menus of a native table, and the buttons of dialogs and menus. A click on a button in Safari does not focus it, so focus stays where it was. A table's scroll region, once it has focus, scrolls itself with the arrow keys, Page Up, Page Down, Home and End, because WebKit on macOS would not scroll it. The [Accessibility Report](../architecture/accessibility_report.md) records what is tested in each engine.

## Announcements

The table has its own live regions: settled search and filter results, sort, page, selection counts, action and save outcomes, and load failures (assertively). One interaction gives one message.

## Manual check

Automated scans support but do not replace a manual check. With a screen reader (VoiceOver with Safari, or NVDA with Firefox):

1. Tab to the table; hear its name and the sort summary.
2. In the grid, move by arrows and hear each cell's column and row; press Enter on a header, then Tab to the resize handle and hear its width.
3. Select a row with Space, and a range with Shift+Space; hear the count.
4. Open a row's Actions menu, run Download, and hear the outcome.
5. Edit a name, submit an invalid one, and hear the message.
6. On `#/files`, view Table: hear "treegrid"; expand `docs` with Right and hear "expanded"; move to `guides` and hear level 2.
7. On `#/table`, check **Sticky header and columns**; in the grid, move to the Reading state header, press Up and hear the group header "Storage"; press Down and hear Reading state again; move to a cell and hear both its column and its group.
8. Open Preferences, Tab to "Reorder Modified", press Space and hear it picked up with its position; press Up twice and hear each position; press Space and hear where it was dropped.
9. On `#/table`, Tab to "Filter Objects"; hear a combobox; press Down and hear the Properties group and "Name"; type `Reading state = ` and hear the values; press Down and Enter on Deep-frozen, and hear the filter added and the match count. Type `Size in bytes >= 12kb` and Enter, and hear "Enter a number"; press Escape twice. Tab to the Deep-frozen token, press Enter, change its value, Apply, and hear the change; add a second token, Tab to its join and choose "or".
10. On `#/table/remote`, check "Fail the next suggestion request", type `Name = ex` in the filter and hear "Couldn't load values"; without leaving the box, press Up, hear "Retry loading values", press Enter and hear the values.
