---
'@wolfmcnally/hielo-core': minor
'@wolfmcnally/hielo': minor
---

Add opt-in row virtualization to `ResourceTable` and `ResourceTree` (`virtualization: { height, overscan?, estimatedRowSize? }`): only rows in and near view render, every row stays reachable by keyboard, a virtualized table is a grid or treegrid, and a virtualized tree keeps its group structure by rendering each item with its ancestors. Add bounded `expandAll`, `expandSiblings` and `collapseAll` to the collection controller, `planExpansion` in `@wolfmcnally/hielo-core`, and `*` in the tree. The grid's focus now falls back to where its row was last seen.
