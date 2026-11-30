# ADR-002: An Owned Headless Collection Engine

**Status:** Proposed, 2026-11-23. Brief sections 3, 7, 8 and 11.

## Problem

Filtering, sorting, paging, expansion and selection interact. Over a hierarchy their order decides what a user sees, what a count means and what an action touches. A borrowed row model brings someone else's defaults for exactly these interactions.

## Options

1. Adopt TanStack Table's row model and adapt Hielo's semantics around it.
2. Port Cloudscape's collection hooks to framework-neutral TypeScript.
3. Write a Hielo-owned, framework-neutral engine with its own specified pipeline, using Cloudscape's behaviour as a reference.

## Decision

Option 3, in `@wolfmcnally/hielo-core`. For a fully available local dataset the conceptual pipeline is: identity validation and indexing → filter evaluation with ancestor context → stable sort within each sibling group → pagination of root rows → expansion and flattening into visible rows → selection and command affordances. Virtualization happens only in the UI layer and never changes which resources are matched, ordered or selected. The pipeline is conceptual; the engine may index, memoize and recompute incrementally.

### Inherited semantics

- **Sorting** is stable and happens within sibling groups, never by flattening the tree.
- **Pagination** of a hierarchy pages filtered, sorted root rows; expanded descendants follow their root and take no page slot. Page count is computed over roots after filtering.
- **Filtering** shows the union of matching rows and their ancestor chains. A non-matching row appears only as an ancestor of a match and is marked as context; rows that neither match nor lead to a match are omitted, including non-matching children of a matching parent. A matching root therefore keeps a non-matching child that leads to a matching grandchild.
- **Search-derived expansion** reveals every matching branch through all its ancestors, whether or not an ancestor itself matches. It is derived from the query and never written into the user's expansion state, which applies again unchanged when the filter clears.
- **Counts**: for local data, `matchingCount` counts matching rows at every depth and excludes context rows. A remote source may leave it unknown, and the engine never computes a count over unloaded rows.

## Rationale

Hielo's defining behaviour is the combination of hierarchy, filtering, paging and selection, so it owns those contracts and tests them without a UI. TanStack Table's defaults and version-specific Svelte adapters would be fought rather than used. Cloudscape's hooks are React hooks over in-memory arrays; their behaviour is a valuable reference, recorded in the [inspiration map](../cloudscape_inspiration.md), but two of their defaults differ from Hielo's contract: their filtered count counts retained roots, and their selection is pruned to the rows currently visible.

### Implemented semantics (collection algorithms phase)

`projectCollection` in `@wolfmcnally/hielo-core` implements this pipeline for local data. Choices marked *proposed* are working defaults the owner may still overrule.

- **Validation.** The records are checked with `validateHierarchy` first; any violation, including a missing parent, refuses the projection, because local data is complete.
- **Text.** *Proposed:* text is normalized by Unicode compatibility decomposition, removal of combining marks and locale-independent lower-casing (not full case folding: "ß" does not match "ss"). The search text splits on whitespace; every token must occur in one of the record's searchable strings, which the consumer chooses. Free text and the filter expression combine with AND.
- **Filter expressions.** *Proposed:* `null` and `undefined` are missing; `= null` matches a missing property and `!= null` a present one; strings compare after normalization; objects, arrays, `NaN` and infinite numbers are unsupported on either side and make every comparison false; scalars of different types are unequal and are never ordered; `contains` applies to strings. Expressions of any depth are evaluated and compared without recursion, and two filters are equal when they have the same structure and values (`NaN` equals itself).
- **Order.** *Proposed:* sorting is stable and by the rules in priority order. Booleans, finite numbers, valid dates and strings rank in that order; strings compare by their normalized form, by Unicode code point except that runs of ASCII digits 0–9 compare by numeric value, ties broken by exact code points, so the order is identical on every host for a given Unicode version. Missing and unsupported values (null, undefined, `NaN`, invalid dates, objects) sort last in both directions. A column may supply its own comparator; it orders present values only, and null, undefined, `NaN` and invalid dates still sort last. A sort rule naming a column the consumer did not declare is ignored.
- **Pages.** Offset pages count from 1. *Proposed:* any integer index outside the pages that exist is clamped to the nearest one, and an empty result has one empty page; a fractional or non-finite index or a size below 1 is refused. Local data pages by offset only.

## Consequences

- The behaviour is specified by the acceptance vectors in the workspace's `fixtures/hierarchical-pagination.json`, which the engine passes, along with seeded property tests (sorting never changes membership, every displayed match has its ancestors, pages partition the roots).
- Scroll position on a query change is a view concern; the controller and table phases own it (ADR-007).
- Remote sources own their filtering, sorting and paging (ADR-004); this pipeline describes local data.
