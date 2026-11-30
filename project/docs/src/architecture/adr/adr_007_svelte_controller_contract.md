# ADR-007: The Svelte Controller and Controlled/Uncontrolled State

**Status:** Proposed, 2026-11-23. Brief sections 9 and 10.

## Problem

A toolbar, filters, a table or tree and bulk actions must share one collection state without implicit global coupling, and consumers need to own state when they persist or route it.

## Options

1. Each component owns its own state; consumers synchronize through events.
2. A context-provided singleton collection per page.
3. An explicit controller object, created internally for simple cases or by the consumer for coordination, with documented precedence between controlled props and internal state.

## Decision

Option 3. `@wolfmcnally/hielo` wraps `@wolfmcnally/hielo-core` in a Svelte 5 reactive controller (`.svelte.ts` modules using `$state` and `$derived`), created with a source, an id accessor and selection and preference settings. A component accepts either a consumer-owned controller or creates its own; nothing assumes a shared singleton or context. Every change is reported through a typed callback (`onSelectionChange`, `onQueryChange`, `onAction`), and the brief requires the precedence between controlled and uncontrolled state to be deliberate and documented.

### Proposed choice

**Controlled props win.** When a consumer passes a value as a controlled prop, it takes precedence over the component's internal state, which then follows the prop; changes are reported through the callbacks and applied only when the consumer passes the new value back.

Server rendering produces deterministic markup from the initial state; measurement, autofocus and portals run only in the browser. Accessible state derives from the same source of truth as visual state.

### Implemented contract (async coordination phase)

`createResourceCollection` in `@wolfmcnally/hielo/state` implements this decision. Choices marked *proposed* are working defaults the owner may still overrule.

- **Data.** The controller takes local records, projected synchronously with `projectCollection`, or a remote source handled by the request coordinator (ADR-004).
- **Owned and controlled state.** Query, selection and expansion are each given as `{ initial }`, which the controller owns, or `{ value }`, which the consumer controls. A controlled value wins: a change calls `onQueryChange`, `onSelectionChange` or `onExpansionChange` with the proposed value and takes effect only when the consumer's value changes. A query change applies the retention policy once, whichever side made it.
- **Connection.** `connect()` starts loading and returns its disconnect. Components call it from `$effect`, which never runs during server rendering, so server markup depends only on the initial state. Connections are counted, and the last disconnect cancels every request in flight. A controlled value changed while no connection is open takes effect, including retention and the view revision, when the controller next connects; imperative calls such as reload first bring it up to the effective query and dispatch nothing while that query is refused.
- **Selection.** Selection, select-all and range selection act only on rows from the current query, and a consumer-supplied predicate disables rows.
- **Scroll position.** *Proposed:* `viewRevision` changes once each time the root result set is replaced: when a remote root page arrives, or when the local text, filter, sort or page changes. Views return to the top when it changes; expansion, selection and child loads never change it. The table phases apply it.
- **Departures from the decision text.** *Proposed:* there is no id accessor, because every record carries its own `id` (ADR-005). The `onAction` callback and preference settings are left to the flat-resource-table phase, which owns actions and preference UI.

## Amendment: actions, preferences and the table (flat-resource-table phase)

*Proposed*, 2026-11-24: reversible working defaults the owner may overrule.

- **Actions and preferences are table props.** The controller keeps data, query, selection and expansion. `ResourceTable` reports `onAction`, with an immutable snapshot of every target id, the loaded records and the query, and `onPreferencesChange`.
- **One owner per field.** Sort and page size live in the query, owned by the controller; column order, visibility, widths and density live in the preferences, owned by the table or controlled by the consumer. A reported preferences snapshot merges both. `queryFromPreferences` builds an initial query from saved preferences and the source's capabilities; the table uses it when it creates the controller.
- **Controller facts for views.** The controller exposes `kind`, the effective `policy`, `pageIndex`, a remote offset page count derived from reported counts, `goToPage`, `isDisabled`, and `selectPage`/`deselectPage`, each one change over the current page's selectable rows.
- **Column-derived local data.** `columnData(columns)` derives a local controller's filter access and sort columns from the table's column definitions, so a consumer-owned controller and its table share one definition.

## Rationale

An explicit controller makes ownership visible and testable, keeps `@wolfmcnally/hielo-core` free of framework state, and lets advanced consumers coordinate components without forking them.

## Consequences

- Phase 3 implements the controller and the public state and event API, including the scroll-position policy when the query changes (brief section 8).
- Snippets provide custom cells, labels, row details, toolbar content and empty or error states.
