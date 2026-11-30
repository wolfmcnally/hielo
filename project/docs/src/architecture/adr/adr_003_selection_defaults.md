# ADR-003: Selection Modes, Select-All Scope and Retention

**Status:** Proposed, 2026-11-23. Brief sections 7, 8, 10 and 11.

## Problem

Selection decides what a bulk action touches. Implicit defaults (selecting what happens to be rendered, silently pruning or keeping rows the user can no longer see) are where surprising bulk operations come from.

## Options

For retention, three defaults were considered: prune selection to the rows currently visible (Cloudscape's default without `keepSelection`), keep selected ids always, or clear when the query's membership changes. For select-all, the candidates are the brief's scopes: `visible`, `page`, `loaded` and `allMatching`.

## Decision

Selection is described by four orthogonal policies: `mode` (`none`, `single`, `multiple`), `selectAllScope` (`visible`, `page`, `loaded`, `allMatching`), `hierarchyPolicy` (`independent`, `cascade`) and `retention` (`clearOnQueryChange`, `retainIds`).

### Inherited semantics

- `hierarchyPolicy` defaults to `independent`; `cascade` is opt-in and applies to loaded descendants only, never inventing unloaded children.
- Expanding or collapsing never selects or deselects anything; sorting never changes selected ids.
- Range selection follows the logical display order, not DOM or virtual indexes.
- `allMatching` requires explicit provider support.
- Bulk actions receive ids plus their source and query context and never require every item in memory; the UI always states the select-all scope and the number of selected resources.
- Disabled rows cannot be selected and are skipped by select-all.

### Proposed choices

1. **Retention trigger.** The default retention is `clearOnQueryChange`, and a query change means a change of the free text or of the structured filter expression, and nothing else. Page navigation keeps selected ids, so a user may select across pages before acting; the visible selection count is what keeps that honest.
2. **Page select-all.** The default `selectAllScope` is `page`: every selectable row of the current *logical* page, meaning its root rows and their expanded, loaded descendants in display order, regardless of which rows a virtualized viewport has mounted.
3. **Selection off by default.** When `mode` is omitted it is `none`; a consumer opts into selection.

### Open question

`visible` means the rows the view shows: the brief's pipeline pages the roots and then flattens them with their expanded, loaded descendants, so `visible` selects the current page's rows and the loaded children of expanded parents, never collapsed descendants or other pages, and never the set of rows a viewport has mounted. That is the `page` scope, so the two select the same resources in every current view (proposed with the states-locale-baselines phase).

## Rationale

Pruning selection to visible rows, as Cloudscape does by default, makes collapsing a parent or turning a page silently deselect rows, which contradicts the rule that expansion never changes selection. Clearing when the text or filter changes removes the case where a bulk action reaches rows that no longer match what the user is looking at. Defining the page logically keeps virtualization from redefining what "select all" selects.

### Implemented interactions (collection algorithms phase)

- Cascade applies to direct select and deselect only. Select-all and range selection select exactly the ids of their scope; cascade adds nothing to them.
- `page` select-all takes the projection's rows of the current page; `loaded` takes every matching loaded resource, including those on other pages and inside collapsed branches. `visible` selects what `page` selects. `allMatching` is refused until a source that declares `selectAllMatching` resolves it.
- Single mode holds at most one resource; select-all and range selection are refused in it.
- A range runs from the anchor to the target in logical display order, skipping disabled rows. A target outside that order is refused. Without an anchor in that order, it selects the target and makes it the anchor.
- With selection off (mode `none`) no operation changes the selection, including deselection and a query change.
- A query change clears the selection under `clearOnQueryChange` only when the free text changes or the filter is structurally different; rebuilding an equal filter keeps it.

## Consequences

- The workspace's `fixtures/selection.json` encodes these defaults, the opt-in policies and the disabled-row rule as step sequences; Phase 2 makes the engine pass them.
- Components document their effective policy; a component may choose a different default only with a stated reason.
