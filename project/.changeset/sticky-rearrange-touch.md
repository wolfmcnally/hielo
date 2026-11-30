---
'@wolfmcnally/hielo-core': minor
'@wolfmcnally/hielo': minor
---

Add sticky regions, grouped column headers, rearranging and touch support. `ResourceTable` gains `stickyHeader`, `stickyColumns` (`{ first, last }`) and `columnGroups`, with a column's `group`; the table primitives gain `sticky` (a `StickyPlace`, exported), `colspan` and group headers, and `TableRoot` gains `stickyHeader`. `ResourceTree` and a hierarchical `ResourceTable` gain `rearrange` (`Rearrange`, exported with `MoveRules`): drag to move, optional drag to reorder, and a built-in Move…, Move up and Move down. The Preferences dialog's columns gain a drag handle with pointer, touch and keyboard dragging. Coarse pointers get targets of at least 24 by 24 pixels and a long press on a table row opens its actions. `@wolfmcnally/hielo-core` adds `validatePlacement` and `Placement`, and `MoveRefusal` gains `other-parent` and `invalid-anchor`.
