---
'@wolfmcnally/hielo-core': patch
'@wolfmcnally/hielo': patch
---

Give disabled rows one rule in ResourceTable, ResourceTree and Cards: the collection controller's `isDisabled` alone decides which rows are disabled, and each view's reason only explains them. A disabled row now also refuses row activation, inline editing and its own row actions in ResourceTable, as it already refused them in ResourceTree. With a supplied collection, a ResourceTree reason no longer disables an item the controller leaves enabled.

Make `SourceCapabilities.selectAllMatching` optional, and refuse `selectAllScope: 'allMatching'` by returning the selection unchanged where `selectAll` used to throw.

Check every CSS length prop the same way before it is declared: `Grid`, `ColumnLayout`, `ContentLayout`, `KeyValuePairs`, `Cards`, `TableRoot`, `ResourceTable` and virtualized regions now ignore a value that could end its style declaration, as `Header` and `Container` did.

Match property filter suggestions with the same locale-aware case folding that reads the typed phrase.

Require `capabilities` in `createGroupedRequestCoordinator` and refuse an unsupported query with `UnsupportedQueryError`, as `createRequestCoordinator` does. ResourceTree and Cards now refuse a grouped collection with a `TypeError`.
