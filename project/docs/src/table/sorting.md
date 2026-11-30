# Sorting

Activating a sortable header's button sorts by that column ascending; activating the sorted column again toggles its direction. A sorted table does not return to unsorted by header activation (as Cloudscape). Every sort change returns to the first page.

With `multiSort`, Shift with the activation adds the column as the next sort key, or toggles its direction when it already is one; plain activation replaces every key with that column. Secondary keys show their priority number. Set `multiSort="menu"` to also offer **Add or reverse a sort key** in the toolbar when sorting is supported and a sortable column is visible. Choose a column to append it ascending or reverse its direction in place. The menu works with pointer, touch and keyboard.

In the [ResourceTable preview](overview.md), choose **Multiple sort keys**. Sort by Region first, then add Name from **Add or reverse a sort key**. Choose Name again from the menu to reverse the two US East rows while Region stays primary. The example sorts its local records.

## Accessibility

- `aria-sort` is on the primary sorted header only, as ARIA expects one sorted header at a time.
- A secondary key's button is described as, for example, "Sort 2, descending".
- The table's description summarizes every key, hidden columns included: "Sorted by Size, descending, then Name, ascending".
- An accepted sort change announces the same ordered list as the table description. For example, "Sorted by Size, descending, then Name, ascending". If the owner declines a controlled change, the current list stays in effect.

## Remote sources

A column is sortable only when the source declares sorting; the source then orders every page. The table never re-sorts a remote page (ADR-004).

## Order

Local sorting is stable and follows Hielo's value order (ADR-002): booleans, numbers, dates and strings, strings by their normalized form with digit runs compared by value; missing values sort last in both directions. A column's `compare` orders its present values.
