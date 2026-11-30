---
'@wolfmcnally/hielo-core': minor
'@wolfmcnally/hielo': minor
---

Add hierarchy. `@wolfmcnally/hielo-core` gains `hierarchyPositions`, `validateMove` and `nextTreeItem`, an `expandable` and `expanded` fact on every projected row, and `cancelChildren` on the request coordinator. `@wolfmcnally/hielo` gains `ResourceTree`, the WAI-ARIA tree view over the shared collection controller, `MoveDialog`, and a `hierarchical` `ResourceTable`, a treegrid with the treegrid keyboard model; `TableRoot` takes `treegrid` and `TableRow` its level, position and expanded state. `TableAction` is renamed `ResourceAction`. Local records expand only when they have child records, revealed branches stay open while a search applies, and collapsing a parent cancels its children's load.
