# Feature Coverage

Where each clause of the v1 functional contracts for `ResourceTable` and `ResourceTree`, and each of the representative end-to-end scenarios, is checked. A check is a test file and a test title; browser specs are under `project/apps/playground/e2e/`, component tests under `project/packages/svelte/test/`, core tests under `project/packages/core/test/`. A manual check names the chapter that holds its script.

## ResourceTable

| Capability | Clause | Checked by |
|---|---|---|
| Data | Local arrays | `table-filter-page.spec.ts` "local search filters at once and shows its match count"; `projection.test.ts` "pages sorted roots and clamps an integer index to the pages that exist" |
| Data | Asynchronous remote providers | `table-filter-page.spec.ts` (remote) "numbered pages follow the matching count"; `coordinator.test.ts` "exposes counts only when the source declares them and the page reports them"; `property-filter.spec.ts` "the same filter gives the same objects locally and remotely" |
| Data | Loading | `table-states.spec.ts` "the first load shows placeholders, busy and named Loading, still under reduced motion" and "the first remote load shows a loading view, and a held request dims stale rows"; `locale-ssr.test.ts` "shows placeholders while the first page loads, busy and named Loading" |
| Data | Empty | `table-ssr.test.ts` "renders deterministically, with both live regions present and empty"; `visual.spec.ts` state captures; `primitives-ssr.test.ts` "gives the empty state a real heading" |
| Data | Error and retry | `table-states.spec.ts` "a failed first load says why and recovers through Retry" and "a failed load offers Retry and announces itself assertively" |
| Data | Refresh | `table-states.spec.ts` "a failed load offers Retry and announces itself assertively" (Refresh with rows shown); `locale.spec.ts` "every table and tree state" |
| Columns | Typed definitions | `table-columns.test.ts` "sorts by the column value and its comparator"; the playground compiles under `svelte-check` |
| Columns | Custom cell snippets | `table-controlled.spec.ts`; `locale.spec.ts` "a German locale formats counts, sizes and dates" (a date cell snippet) |
| Columns | Visibility | `table-preferences.spec.ts` "hidden and moved columns, page size and density persist across a reload" and "Cancel discards the draft, and the row-header column cannot be hidden"; `table-ssr.test.ts` "keeps the row header when preferences hide every column" |
| Columns | Ordering | `table-preferences.spec.ts` "the buttons, pointer dragging and keyboard dragging save the same order"; `table-columns.test.ts` "orders listed columns first, then the rest, ignoring unknown and repeated ids" |
| Columns | Resizing | `table-preferences.spec.ts` "columns resize by keyboard and pointer within bounds, in pixels, and persist" |
| Columns | Width bounds | `table-columns.test.ts` "clamps widths to the column bounds" |
| Layout | Horizontal scrolling | `sticky.spec.ts` "the header and the pinned columns stay in place while the region scrolls both ways" |
| Layout | Responsive behaviour | `table-states.spec.ts` "at 400 px wide the toolbar wraps and the page does not scroll sideways" and "at 360 px wide, cells keep words whole and a table with set widths scrolls sideways"; `file-browser.spec.ts` "at 360 px wide the table scrolls sideways from the keyboard, the page does not"; `touch.spec.ts` "a narrow table keeps words whole and scrolls sideways"; `menu.spec.ts` "in a viewport narrower than its minimum width, a menu stays inside it" |
| Layout | Optional sticky headers and columns | `sticky.spec.ts` (four tests); `visual.spec.ts` "the sticky table scrolled under its header and pinned column" |
| Layout | Density variants | `theme.spec.ts` "compact density lowers a button"; `visual.spec.ts` captures in both densities; `table-preferences.spec.ts` "a density-only change keeps the current page" |
| Sort | Single column | `table-sort-select.spec.ts` "a header sorts ascending, then toggles; Shift adds a described secondary key" |
| Sort | Multiple columns | the same test; `sort.test.ts` "breaks ties with later keys in priority order"; `table-helpers.test.ts` "appends a new key or toggles an existing key in place with additive" |
| Sort | Accessible sort state | `hydration.spec.ts` "hydration adopts the server-rendered table and its state, and the table works" (`aria-sort`); `table-controlled.spec.ts` "a declined sort is not announced; an accepted one is" |
| Sort | Custom comparators | `sort.test.ts` "lets a column supply its own comparator for present values" and "puts missing values last for a custom comparator in both directions" |
| Filter | Search box | `table-filter-page.spec.ts` "local search filters at once and shows its match count" and "the search waits for a pause, and Clear filters cancels a pending one" |
| Filter | Property and operator filters | `property-filter.spec.ts` "typing builds the expected OR filter by keyboard alone" and "choosing suggestions builds the same filter by pointer"; `filter-properties.test.ts` |
| Filter | Chips and clear-all | `table-filter-page.spec.ts` "tokens add, remove and clear, and a size token compares numbers"; `table-states.spec.ts` "no matches offers Clear filters, which restores the rows" |
| Paging | Local pages | `table-filter-page.spec.ts` "the local table jumps to a page hidden by the page number gap" |
| Paging | Remote offset | `table-filter-page.spec.ts` "numbered pages follow the matching count"; `collection.svelte.test.ts` "pages forward by offset only from a confirmed page, and drops counts from another scope" |
| Paging | Remote cursor | `table-filter-page.spec.ts` "cursor pages go back and forward with a known total shown only as text"; `cursor.test.ts` |
| Paging | Page size preferences | `table-preferences.spec.ts` "hidden and moved columns, page size and density persist across a reload" |
| Paging | Accurate counts when known | `collection.svelte.test.ts` "counts remote offset pages from the matching count, or the total only without a filter"; `table-states.spec.ts` "without counts, an empty later page offers the previous page and keeps the filter" |
| Selection | None, single, multiple | `selection-policy.test.ts` "keeps single mode to one id and refuses bulk selection in it" and "changes nothing while selection is off"; `table-controlled.spec.ts` "a declined radio choice leaves the accepted row checked" |
| Selection | Range | `table-sort-select.spec.ts` "Shift selects a range by pointer and by Shift+Space"; `selection-policy.test.ts` range tests |
| Selection | Visible and page select-all | `table-sort-select.spec.ts` "the page checkbox selects the page, shows mixed, clears it and keeps other pages"; `selection-policy.test.ts` "selects the shown rows for visible select-all, as page select-all does" |
| Selection | Disabled reasons | `table-sort-select.spec.ts` "a locked row is focusable, explains itself, and Space leaves selection unchanged"; `table-ssr.test.ts` "labels the page checkbox and resolves a disabled row reason reference" |
| Selection | Clear selection | `table-actions.spec.ts` "a row menu runs an action on that row and reports it" (Clear selection while an action is pending); `table-sort-select.spec.ts` "selection survives sorting and paging, and a text change clears it with one announcement" |
| Commands | Row actions | `table-actions.spec.ts` "a row menu runs an action on that row and reports it" |
| Commands | Multi-select toolbar and dropdown | `table-actions.spec.ts` "bulk actions explain why they are unavailable, and act on every selected id" |
| Commands | Eligibility | `table-actions.spec.ts` "an ineligible row action is disabled with its reason" and "a rule about every selected resource waits for a complete snapshot"; `table-actions.svelte.test.ts` "gives the eligibility reason, and refuses an empty selection" |
| Commands | Pending and failed states | `table-actions.spec.ts` "a row menu runs an action on that row and reports it" (the pending row action keeps its target) and "a failed action shows and announces its message on its own target"; `button-checkbox.spec.ts` "a loading button ignores activation" |
| Hierarchy | Expandable nested rows | `treegrid.spec.ts` "expands by pointer and moves focus to the row, so the arrows act on it" |
| Hierarchy | Indentation | `tree-ssr.test.ts` "renders a hierarchical table as a treegrid with row levels and expanded parents"; `visual.spec.ts` "the hierarchical table" |
| Hierarchy | Lazy children | `treegrid.spec.ts` "retries a failed prefix and shows more from the keyboard, on the state rows"; `coordinator.test.ts` "asks for children with the scope and a cursor page when the source pages by cursor" |
| Hierarchy | Ancestor-aware filter semantics | `property-filter.spec.ts` "a type filter keeps the matching files' folders in the ${view}"; `projection.test.ts` "shows every branch leading to a match open while searching, whatever the expansion" |
| Editing | Opt-in cell editing | `table-edit.spec.ts` "Enter starts editing, Escape cancels and returns focus to the cell"; `table-ssr.test.ts` "is a native table when read-only and a grid with page-local counts when editable" |
| Editing | Validation | `table-edit.spec.ts` "a validation message blocks the save" |
| Editing | Commit and cancel | `table-edit.spec.ts` "a successful save shows the canonical value" and "a click outside cancels an editor not yet submitted" |
| Editing | Optimistic and async error support | `table-edit.spec.ts` "a held save shows the submitted value; a rejection reverts with its message" and "a save rejected after paging away neither reopens nor takes focus" |
| Preferences | Column hide and show | `table-preferences.spec.ts` "hidden and moved columns, page size and density persist across a reload" |
| Preferences | Reorder | `table-preferences.spec.ts` "reordering columns by dragging" tests |
| Preferences | Density | the same reload test; `table-preferences.spec.ts` "a density-only change keeps the current page" |
| Preferences | Page size | the same reload test |
| Preferences | Saved view serialization | `preferences.test.ts` "round-trips through JSON, keeping hidden and reordered columns in place" and its validation tests |
| Rendering | Optional row virtualization | `scale.spec.ts` "counts every row, renders only a window, and reaches both ends by keyboard"; `performance.spec.ts` exact budgets |
| Rendering | Stable keys | `table-sort-select.spec.ts` "sorting keeps a row node and its selection" |
| Rendering | No forced virtualization for small sets | `table-states.spec.ts` "no matches offers Clear filters, which restores the rows" (all twenty rows rendered without a window); `table-ssr.test.ts` "renders deterministically, with both live regions present and empty" |
| Accessibility | Header and cell semantics | `table-ssr.test.ts` "is a native table when read-only and a grid with page-local counts when editable"; `accessibility.spec.ts` table showcase tests |
| Accessibility | Keyboard navigation | `table-grid.spec.ts` "the grid is one tab stop, and arrows, Home, End, Ctrl corners and Page keys move"; manual script in [Keyboard and Accessibility](../table/keyboard.md) |
| Accessibility | Announcements | `table-filter-page.spec.ts` "a filter change through a held request is announced once, when it settles"; `table-states.spec.ts` "a failed load offers Retry and announces itself assertively" |
| Accessibility | Labels | `accessibility.spec.ts` (axe over every combination); `locale.spec.ts` (every name from the catalogue) |
| Accessibility | Focus restoration | `table-grid.spec.ts` "focus falls back to the same position when its row goes"; `table-actions.spec.ts` "deleting a row through its confirmation returns focus to the table" |
| Polishing | Skeleton and loading states | `table-states.spec.ts` "the first load shows placeholders, busy and named Loading, still under reduced motion"; `visual.spec.ts` "the loading, empty, no-match, failed and refresh-failed states" |
| Polishing | No-results content | `table-states.spec.ts` "no matches offers Clear filters, which restores the rows" |
| Polishing | Keyboard shortcuts where appropriate | `table-grid.spec.ts` "F2 on an editable cell edits"; `tree.spec.ts` "opens the item actions with Shift+F10 and returns to the item on Escape" |

## ResourceTree

| Capability | Clause | Checked by |
|---|---|---|
| Hierarchy | Arbitrary nesting depth | `scale.spec.ts` "a deep item keeps its ancestors and group around it; typeahead reaches far items" (twenty levels); `projection.test.ts` "projects a very deep chain without exhausting the stack" |
| Expansion | Keyboard and mouse expansion | `tree.spec.ts` "moves through levels with the arrow keys, Home and End" and "a click on the disclosure opens a folder and leaves selection alone" |
| Expansion | Expand and collapse all with safety limits | `scale.spec.ts` "Expand all stops at the row limit and says so" and "Expand all starts exactly its listing limit, and Collapse all aborts those listings"; `expand.test.ts` |
| Expansion | Persisted controlled state | `collection.svelte.test.ts` "restores a persisted controlled expansion in a new controller", "proposes controlled selection and expansion without applying them" and "loads children when a controlled expansion set gains a member in place" |
| Remote children | Async and lazy loads | `file-browser.spec.ts` "lists prefixes lazily, shows more, and offers no search" |
| Remote children | Progress | the same test (the parent's Loading item); `hierarchy-display.test.ts` "reports a settled load once and nothing when a load is cancelled" |
| Remote children | Cancellation | `file-browser.spec.ts` "retries a failed prefix and cancels a load when its parent collapses"; `coordinator.test.ts` "cancels a collapsed parent's loads and its descendants' but not other parents" |
| Remote children | Retry | the same browser test; `coordinator.test.ts` "appends a continuation, coalesces repeats, and retries the failed cursor" |
| Remote children | Partial subtrees | `hierarchy.test.ts` "accepts a tree whose children are unknown or not yet loaded"; `remote-object-store.test.ts` "distinguishes an unloaded prefix from an empty one" |
| Selection | Single and multiple | `tree.spec.ts` "finds items by typed prefix and keeps focus distinct from selection"; `hydration.spec.ts` (single selection off the first window) |
| Selection | Independent and cascading policies | `selection-policy.test.ts` "selects a range in logical display order, skipping disabled rows, without cascading" and "cascades through a very wide sibling group without exhausting the stack" |
| Selection | Range | `tree.spec.ts` "finds items by typed prefix and keeps focus distinct from selection" (Shift+Space extends the selection in the dedicated tree); `rearrange.spec.ts` "Move… acts on the same selection a drag does" (a Shift+click range) |
| Selection | Disabled items | `collection.svelte.test.ts` "skips disabled rows in direct, range and select-all selection" |
| Navigation | Arrow, Home and End keys | `tree.spec.ts` "moves through levels with the arrow keys, Home and End"; `keyboard.test.ts` |
| Navigation | Typeahead | `tree.spec.ts` "finds items by typed prefix and keeps focus distinct from selection"; `navigation-model.test.ts` "finds a typeahead match anywhere in the displayed items" |
| Navigation | Focus distinct from selection | the same browser test |
| Presentation | Custom item labels, icons and badges | `visual.spec.ts` tree captures (the file browser's icon and size snippets); `accessibility.spec.ts` file browser tests |
| Presentation | Secondary metadata | the same captures (sizes after the name) |
| Presentation | Active item treatment | `tree.spec.ts` "keyboard focus stays visible beside the selected item"; `visual.spec.ts` "the file tree with open folders and a selected item"; `hydration.spec.ts` "hydration adopts a virtualized tree with its selected item off the first window" |
| Actions | Context menu or explicit actions | `tree.spec.ts` "opens the item actions with Shift+F10 and returns to the item on Escape"; `touch.spec.ts` "a long press on an item opens exactly one actions menu" |
| Actions | Rename and edit | `tree.spec.ts` "renames with F2, keeping a rejected save open with its message"; `file-browser.spec.ts` rename tests |
| Actions | Disabled reasons | `tree.spec.ts` "a disabled item says why, and refuses rename and actions" |
| Rearrangement | Opt-in drag | `rearrange.spec.ts` "dragging a folder onto another moves it there, announces it and focuses it"; `touch.spec.ts` "dragging by the grip moves an item, and a refused target changes nothing" |
| Rearrangement | Reorder and reparent | `rearrange.spec.ts` "a reorder drop and Move up give the same order"; `move.test.ts` |
| Rearrangement | Valid-target rules | `rearrange.spec.ts` "a refused target shows why, and releasing there changes nothing"; `move.test.ts` "refuses a target that is moved or lies under any moved resource" |
| Rearrangement | Keyboard alternative | `tree.spec.ts` "moves an item under another parent through the Move dialog, refusing a descendant"; `rearrange.spec.ts` "a reorder drop and Move up give the same order" |
| Filtering | Search with ancestors retained | `file-browser.spec.ts` "search keeps ancestors as context, cannot collapse them, and restores expansion when cleared" |
| Filtering | Auto-reveal of matching branches | the same test; `projection.test.ts` "shows every branch leading to a match open while searching, whatever the expansion" |
| Filtering | Match counts | `file-browser.spec.ts` "switches between tree and table keeping expansion, selection and query" (the controller's matching count, shown beside the search) |
| Rendering | Flattened visible-row representation | `loaded-projection.test.ts` "keeps source order and shows children only under expanded, loaded parents"; `positions.test.ts` |
| Rendering | Virtualization | `scale.spec.ts` virtualized tree tests; `tree-ssr.test.ts` "renders a virtualized tree as its first window plus the tab stop, deterministically" |
| Accessibility | Tree, treeitem and group pattern | `hydration.spec.ts` "hydration adopts a server-rendered treegrid and tree, which then work"; `accessibility.spec.ts` file browser tests |
| Accessibility | Levels and expanded states | the same hydration test (levels, positions and expanded states) |
| Accessibility | Live status | `rearrange.spec.ts` "dragging a folder onto another moves it there, announces it and focuses it"; `locale.spec.ts` live-switch test |
| Resilience | Cycle prevention | `tree.spec.ts` "moves an item under another parent through the Move dialog, refusing a descendant"; `move.test.ts` "refuses a target whose ancestry is incomplete or loops" |
| Resilience | Duplicate-label handling | `tree.spec.ts` "two items with the same name stay distinct" (two `readme.md` items, selected and keyed apart) |
| Resilience | Empty children | `hierarchy-display.test.ts` "reports an empty listing, a continuation with no items, and nothing for a collapsed parent"; `fixtures.test.ts` "keep the empty and unloaded prefixes of the object tree distinct" |
| Resilience | Failure states | `tree.spec.ts` "a failed first load says why and recovers through Retry"; `file-browser.spec.ts` "retries a failed prefix and cancels a load when its parent collapses" |

## End-to-end scenarios

| Scenario | Checked by |
|---|---|
| 1. Filter a nested table, preserving its ancestor path | `property-filter.spec.ts` "a type filter keeps the matching files' folders in the ${view}" |
| 2. Sort, expand, select rows, then switch pages; verify selection policy | `collection.svelte.test.ts` "keeps a selected child through sort, expansion and a page away and back" (the sequence in the controller the views render from, over a paged hierarchy); in the browser, where no playground table is at once hierarchical, sortable and paged, the parts separately: `table-sort-select.spec.ts` "selection survives sorting and paging, and a text change clears it with one announcement" and `treegrid.spec.ts` "selects rows with Space and a range with Shift+Space, leaving with Tab" |
| 3. Change column order and visibility; persist and reload preferences | `table-preferences.spec.ts` "hidden and moved columns, page size and density persist across a reload" |
| 4. Load children asynchronously, collapse during fetch, retry a failed subtree | `file-browser.spec.ts` "retries a failed prefix and cancels a load when its parent collapses" |
| 5. Edit a cell; cancel; reject an async save; restore focus | `table-edit.spec.ts` "Enter starts editing, Escape cancels and returns focus to the cell" and "a held save shows the submitted value; a rejection reverts with its message" |
| 6. Drag and reparent a tree node; reject cycles and invalid targets; keyboard alternative | `rearrange.spec.ts` drag tests; `tree.spec.ts` "moves an item under another parent through the Move dialog, refusing a descendant" |
| 7. Virtualize a large tree, navigate by keyboard, preserve accessible positions | `scale.spec.ts` "a deep item keeps its ancestors and group around it; typeahead reaches far items" and "Left in the treegrid reaches a parent outside the window" |
| 8. Switch light/dark and compact density; compare visual snapshots | `visual.spec.ts` (see [Visual Baselines](visual_baselines.md)); `theme.spec.ts` "the settings bar keeps one theme and density across every page" |
| 9. SSR render followed by hydration | `hydration.spec.ts` (four tests, one under another browser locale and time zone) |
| 10. Validate production package tarballs in a separate Svelte host | `release.spec.mjs` "the vite-svelte example installs, type-checks, builds and runs from the tarballs" and "the sveltekit example installs, type-checks, builds and runs from the tarballs": the two example hosts in `project/examples/`, installed from the unpublished release tarballs. Integration in independent consumer applications has not run; it is the operator's, before publication |

The browser suite runs in Chromium, Firefox and WebKit; screenshots, timing ceilings and touch emulation run in Chromium only. What each engine covers, and the manual audit with assistive technology and real touch devices, are in the [Accessibility Report](accessibility_report.md).
