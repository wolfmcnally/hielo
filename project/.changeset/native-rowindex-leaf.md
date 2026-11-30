---
'@wolfmcnally/hielo': minor
---

TableRoot `rowCount` and TableRow `rowIndex` now render `aria-rowcount` and `aria-rowindex` in native tables too, so a native table showing a window of a larger set reports each row's place in the whole set. ResourceTable states them only in grid and treegrid mode, as before.
