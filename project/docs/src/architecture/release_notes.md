# Release Notes

Draft notes for 0.4.1, generated from the unreleased changesets by `./bin/pnpm run release:docs`. The changelog itself is written by changesets when the operator releases.

## agua-patch-adoption

Packages: @wolfmcnally/hielo (patch).

Qualify Agua 0.2.1 and let applications share compatible Color and IString patches with Hielo. Hielo and Hielo Core still use the same exact version.

## checkable-resource-tree

Packages: @wolfmcnally/hielo (minor).

Add opt-in leaf checking for fully supplied local ResourceTree hierarchies, with mixed branch states and cascades that include collapsed or filtered-out leaves.

## core-and-layout-improvements

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (patch).

Add `createMoveIndex`, `MoveIndex`, and `Typeahead.matchAt` to `@wolfmcnally/hielo-core`, fix `validatePlacement` slice bounds and `groupActionRequest` error handling, and optimize sorting, hierarchy projection, and move validation.

Split layout styles into per-component stylesheets while preserving `@wolfmcnally/hielo/layout.css`, reset scroll position on view changes in `ResourceTree` and `Cards`, and tighten focus and drag cleanup across components.

## resource-table-search-visibility

Packages: @wolfmcnally/hielo (minor).

Allow applications to hide the ResourceTable toolbar's text search with `showTextSearch={false}`.
