# Cloudscape Inspiration Map

Hielo is informed by the [Cloudscape Design System](https://cloudscape.design/) but is not compatible with it: it borrows behavioural ideas, never Cloudscape's React architecture, API names or visual identity. This page records what was examined, at which revision, where Hielo deliberately differs, and any code adapted from it.

## Revisions examined

| Repository | Revision | Commit date | License |
|---|---|---|---|
| [cloudscape-design/components](https://github.com/cloudscape-design/components) | `3d874aa726130bcddb46c2313709374d20ae2bfc` | 2026-11-23 | Apache-2.0 |
| [cloudscape-design/collection-hooks](https://github.com/cloudscape-design/collection-hooks) | `1f48d8124901c0b31353f62c5d6156776b695c7e` | 2026-11-02 | Apache-2.0 |

Both were retrieved on 2026-11-23. Each claim in the deviations table cites the upstream lines it rests on; those lines are kept as verbatim excerpts, with their licenses, in the repository's third-party documentation. The inventory's source paths orient a reader at the examined revision and are not excerpted.

## Pattern inventory

| Pattern | Upstream source | What Hielo takes | Hielo contract |
|---|---|---|---|
| Table | `components/src/table` (selection, sticky header and columns, resizable columns, column display, cell editing, progressive loading) | One component covering selection, sorting, column preferences, sticky regions and inline editing | ADR-003, ADR-006; Phase 5 |
| Nested table | `components/src/table/expandable-rows`; `collection-hooks/src/operations/items-tree.ts` | Expandable rows that page by root and sort within siblings | ADR-002; Phase 6 |
| Tree view | `components/src/tree-view` (tree items, keyboard navigation, connector lines) | A dedicated tree control with tree semantics, not a table with hidden columns | ADR-006; Phase 6 |
| Layout basics | `components/src/space-between`, `components/src/box`, `components/src/grid` | Spacing between elements on the spacing scale, a box with spacing and text styles, and a responsive grid | spacing-box-grid |
| Text filter | `components/src/text-filter` | A search box with a match count | ADR-002; Phase 5 |
| Property filter | `components/src/property-filter` (properties, operators, tokens, free text, async options) | Structured filters as a serializable expression with chips | ADR-002; Phases 5 and 7 |
| Preferences | `components/src/collection-preferences` (page size, content display, density, wrap lines, sticky columns) | A preferences dialog over a serializable schema | ADR-007; Phase 5 |
| Pagination | `components/src/pagination` (page count, open-ended paging) | Page controls that show a count only when one is known | ADR-004; Phase 5 |
| Menu | `components/src/button-dropdown` (items, groups, disabled reasons, main action) | Row and bulk action menus with visible reasons for unavailable actions | ADR-002; Phases 4 and 5 |
| Focus | `components/src/table/table-role/grid-navigation.md`; `components/src/tree-view/keyboard-navigation` | Single-tab-stop grid navigation and tree keyboard maps | ADR-006; Phase 4 |
| Layout | `components/src/table/interfaces.tsx` (header, filter and pagination slots, `variant`, `stickyHeaderVerticalOffset`) | Composite slots arranged by the table, filled by the consumer | ADR-007; Phase 5 |

Cloudscape's published patterns also informed the inventory: the [table view](https://cloudscape.design/patterns/resource-management/view/table-view/), the [table with nested resources](https://cloudscape.design/patterns/resource-management/view/table-with-nested-resources/) and the [table with grouped resources](https://cloudscape.design/patterns/resource-management/view/table-with-grouped-resources/), whose grouping Hielo keeps separate from its tree model (ADR-005).

## Intentional deviations

Each deviation names the acceptance vector that states Hielo's contract; the collection engine passes every vector.

| Behaviour | Cloudscape at the examined revision | Hielo | Vector |
|---|---|---|---|
| Selection when rows leave view | Without `keepSelection`, selection is pruned to the rows currently visible on the page, so collapsing a parent or turning a page deselects rows (`collection-hooks/src/use-collection.ts` lines 31–55) | Expansion, collapse, sorting and paging never change selection; only a text or filter change clears it by default (ADR-003) | `selection.json`: "selection survives expansion, collapse, sort and paging up to a bulk action" |
| Filtered count | Counts the retained root rows (`collection-hooks/src/operations/index.ts` lines 30–35) | Local `matchingCount` counts matches at every depth and excludes context rows; remote counts may be unknown (ADR-002) | `hierarchical-pagination.json`: "a matching root keeps the non-matching child…" (four matches, one root) |
| Expansion under a filter | Expanded rows that leave the visible set are dropped from the expansion state, so clearing the filter does not bring them back, and matching branches are not expanded for the user (`collection-hooks/src/use-collection.ts` lines 57–59) | Matching branches are revealed through their ancestors by a search-derived expansion; the user's expansion is never modified and applies again when the filter clears (ADR-002) | `hierarchical-pagination.json`: "filtering reveals a deep match and clearing the filter restores the user's expansion" |
| Out-of-range page | Resets to page 1 unless `allowPageOutOfRange` is set; an empty result has zero pages (`collection-hooks/src/operations/pagination.ts`) | Clamped to the nearest page that exists; an empty result has one empty page (ADR-002, proposed) | Projection tests |
| Unavailable menu items | Show their reason in a tooltip on highlight (`components/src/button-dropdown/utils/use-button-dropdown.ts` and its item renderers) | *Proposed:* the reason is visible text in the item and its accessible description, readable without hover | Phase 4 menu browser tests |
| Editable table role | Editable cells without keyboard navigation render `role=grid` with only part of the grid model (`components/src/table/internal.tsx` lines 414–424) | Every `role=grid` has the full grid keyboard model (ADR-006) | Phase 5 grid keyboard tests |
| Sorting | A sorted column is ascending or descending; activating it toggles and never returns to unsorted (`components/src/table/header-cell/utils.ts` lines 5–27); the table sorts by one column | Matches single-column sorting. *Proposed:* with `multiSort`, Shift adds secondary keys, each with its priority and direction, and `aria-sort` stays on the primary header | Phase 5 sorting browser tests |
| Page controls | Seven controls around the current page with ellipses, and an open-ended mode (`components/src/pagination/utils.ts` lines 13–62) | Matches the seven-entry window for a known count; a cursor source stays sequential (Previous, page number, Next) even with a total, rather than an open-ended numbered list (ADR-004) | `pageWindow` tests; Phase 5 pagination browser tests |
| Column resizing by keyboard | Enter or Space on the handle enters a resize mode in which arrows resize by 10 px; Enter, Space or Escape leaves it (`components/src/table/resizer/index.tsx` lines 259–310) | *Proposed:* the handle is a focusable separator and arrows resize by 10 px directly, with no separate mode; in the grid, arrows reach it as cell content after Enter | Phase 5 resizing browser tests |
| Column order in preferences | Drag handles with keyboard dragging (`components/src/collection-preferences/content-display`) | *Proposed:* Move up and Move down buttons in this phase; drag-to-reorder arrives with scale-and-polish | Phase 5 preferences browser tests |
| Inline editing | Submit awaits the consumer; Escape and a click outside cancel; a failure keeps the editor with focus in it (`components/src/table/body-cell/inline-editor.tsx` lines 48–91) | Matches, and binds each save to its edit: a save that fails after the user moved on is announced, without reopening the editor or taking focus. *Proposed:* the editor shows the submitted value while saving | Phase 5 editing browser tests |
| Hierarchical table keyboard | Expandable rows always render `role=treegrid`; grid keyboard navigation defaults on for them but can be turned off, leaving the role without its keyboard model (`internal.tsx` lines 171–174 and 639–643; `table-role/grid-navigation.tsx` lines 38–67) | A hierarchical table always has the treegrid keyboard model; it cannot be turned off (ADR-006) | Phase 6 treegrid keyboard tests |
| Spacing between elements | Every child is wrapped in a `div` of its own (`components/src/space-between/internal.tsx` lines 56–69), and sizes are eight named steps | *Proposed:* one flex element whose `gap` spaces its children directly, so a child can still grow or push its siblings and a list's items stay its direct children; sizes are Hielo's six spacing steps | `layout-ssr.test.ts`: "space their children with no element around each" |
| Grid | Twelve columns with per-child spans, offsets, pushes and pulls chosen at container breakpoints, each child wrapped in two `div`s (`components/src/grid/internal.tsx` lines 44–48 and 84–101; `components/src/grid/styles.scss` lines 11–12 and 33–45) | *Proposed:* equal columns of at least a minimum width, as many as fit the Grid's own width; its children are its items. An opt-in twelve-column mode gives per-item span, offset, push and pull through classes the items carry themselves, with no wrappers and no breakpoints, since Hielo has no breakpoint vocabulary yet | `layout.spec.ts`: "the Grid reflows from its own width at a fixed viewport", "a twelve-column Grid spans, offsets, pushes and pulls its items" and "twelve-column placement keeps slots, Tab order, direction and nested gaps" |
| Tree view keyboard | Up and Down move between items, Page Up and Page Down by ten, Home and End to the ends; Left and Right move focus among the controls inside an item rather than closing and opening it, and no typeahead is handled (`components/src/tree-view/keyboard-navigation/index.tsx` lines 192–232) | The WAI-ARIA tree view pattern the brief requires: Right opens a closed parent or moves to its first child, Left closes an open parent or moves to the parent, and typeahead moves by name; items hold no tab-reachable controls, and one Actions menu outside the tree acts on the active item (ADR-006) | `tree.spec.ts`: "moves through levels with the arrow keys, Home and End", "finds items by typed prefix and keeps focus distinct from selection" |

For the Phase 4 primitives, the behaviour Hielo matches was read at the same revision, for orientation rather than as excerpts: a button disabled with a reason stays focusable and exposes the reason (`components/src/button/internal.tsx`); the button dropdown opens on Down and Up Arrow and returns focus on Escape (`components/src/button-dropdown/utils/use-button-dropdown.ts`); the modal dismisses by Escape, close button and overlay and focuses its dismiss button first (`components/src/modal/internal.tsx`); activating a mixed checkbox checks it (`components/src/checkbox/internal.tsx`); the status indicator's eight states (`components/src/status-indicator/internal.tsx`); and the live region's polite and assertive politeness (`components/src/live-region/internal.tsx`).

Where Hielo matches Cloudscape, the match is recorded rather than assumed: root-based pagination of a nested table and the precedence of `treegrid` over `grid` both agree.

## API non-goals and Hielo equivalents

The patterns below describe integration choices and source limits. Use the linked Hielo contracts when translating a Cloudscape integration.

- **React event objects.** Hielo uses Svelte bindings for controlled values, snippets for authored content and typed callbacks for component actions. In [Dialog](../foundations/dialog.md), use `bind:open` and read the dismissal reason from `onDismiss(reason)`. Call `request.preventDefault()` in `onDismissRequest(request)` when an enabled user dismissal needs confirmation. This request is specific to Dialog. Hielo omits a general React `event.detail` or cancellation contract.
- **React portals and mount roots.** Hielo omits Cloudscape's `renderWithPortal`, `popoverRenderWithPortal` and modal-root options. [Popover](../foundations/popover.md) uses the browser's native popover and [Dialog](../foundations/dialog.md) uses its native modal dialog. Both use the browser's top layer. Compose the content where it belongs and use the component's open state and dismissal contract. A caller-selected mount target would be a separate capability.
- **Vendor analytics metadata.** Keep telemetry in the application. For example, record an accepted user dismissal from Dialog's `onDismiss(reason)`. If the application closes Dialog through its binding, record that action in the code that closes it. This pattern uses the application's own analytics client and data policy. Automatic instrumentation and Cloudscape's `analyticsMetadata` schema are outside the component contract.
- **Arbitrary jumps on cursor sources.** [Pagination](../table/pagination.md) uses Previous and Next with a current-page label. Next uses the token from the provider and Previous revisits a page whose token the collection has already stored. A provider-reported total can appear as count text. That total cannot supply a token for an arbitrary page. Use offset paging for numbered navigation when the provider supports offsets and supplies a count for the current listing. With unknown counts, `openEnd` numbers confirmed offset pages only.

## Adapted code

No Cloudscape code has been adapted. When a file is adapted, it gets a row here and the record described in [License and Provenance](license_and_provenance.md).

| Hielo file | Upstream repository | Commit | Upstream path | License | Material changes |
|---|---|---|---|---|---|

## Keeping up with Cloudscape

Review Cloudscape periodically for semantic improvements, especially accessibility and resource-management patterns. Record a newly examined revision in the table above, re-check each deviation against it, and amend the affected ADR when an improvement is adopted. Line-by-line synchronization is a non-goal.
