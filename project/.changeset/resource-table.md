---
'@wolfmcnally/hielo-core': minor
'@wolfmcnally/hielo': minor
---

Add `ResourceTable`, a flat resource-management table with typed columns, sorting (optionally on several columns), search and structured filter chips, pagination, selection with ranges and page select-all, row and bulk actions, preferences with column visibility, order and resizing, opt-in inline editing and an ARIA grid keyboard model, plus its exported toolbar parts `TextFilter`, `FilterChips`, `Pagination` and `TablePreferences` and the helpers `columnData` and `queryFromPreferences`. The collection controller gains `kind`, `policy`, `pageIndex`, a remote offset page count, `goToPage`, `isDisabled`, `selectPage` and `deselectPage`; `@wolfmcnally/hielo-core` gains `toggleSort`, `pageWindow`, `nextGridCell`, filter-chip conversion and exact-id selection. `Menu` takes an `ariaLabel`, and a `Dialog`'s `returnFocus` may be a function.
