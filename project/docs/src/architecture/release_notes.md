# Release Notes

Draft notes for 0.3.0, generated from the unreleased changesets by `./bin/pnpm run release:docs`. The changelog itself is written by changesets when the operator releases.

## checkable-resource-tree

Packages: @wolfmcnally/hielo (minor).

Add opt-in leaf checking for fully supplied local ResourceTree hierarchies, with mixed branch states and cascades that include collapsed or filtered-out leaves.

## collection-controls

Packages: @wolfmcnally/hielo (minor).

Give MoveDialog an optional initial destination. It can follow a known path through a lazy source, including paged children, and waits for confirmation before moving. Existing destination validation still applies.

Allow Cards to hide its stock text search and preferences controls independently. Both remain visible by default.

Let DateRangePicker accept one-sided or same-minute absolute ranges with `allowOpenEndedAbsoluteRange`. Endpoints stay in wall-clock time, and the default validation stays strict.

## resource-table-search-visibility

Packages: @wolfmcnally/hielo (minor).

Allow applications to hide the ResourceTable toolbar's text search with `showTextSearch={false}`.
