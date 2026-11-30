# ADR-004: Provider Capabilities and Query Semantics

**Status:** Proposed, 2026-11-23. Brief sections 7, 8 and 12.

## Problem

A remote source may return one page of a result it alone can filter and sort. If the client re-sorts or counts that page, the interface implies a completeness it does not have.

## Options

1. Treat every source as local and load what is needed to answer each query.
2. Give each source a fixed remote protocol.
3. Let each source declare which query operations it performs authoritatively, and let the engine and UI offer only what is declared.

## Decision

Option 3; the brief requires the behaviour below, and this record adds no choice of its own. A `ResourceSource<T>` loads roots and, optionally, children for a `CollectionQuery` with an `AbortSignal`, and declares its capabilities: which of text search, structured filtering, sorting, offset or cursor paging, total counts, matching counts and `allMatching` selection it supports. A local array source performs text search, structured filtering, sorting, offset paging and every count over its data; cursor paging applies to remote sources. A remote source owns authoritative filtering, sorting and paging; the engine never sorts a single server page and presents it as globally sorted, and never fabricates a total or page count the source cannot supply. Which page navigation a cursor source offers follows from the counts and capabilities it declares.

Request handling uses monotonic request generations so a stale response never overwrites a newer one, with per-node loading and error state for lazily loaded children. The engine performs no storage writes, routing or network calls of its own.

## Rationale

Capabilities rather than a protocol keep Hielo free of any back-end assumption while letting the UI be truthful: a column that cannot be sorted remotely is not offered as sortable.

### Implemented semantics (async coordination phase)

`createRequestCoordinator` in `@wolfmcnally/hielo-core` implements request handling for a remote source. Choices marked *proposed* are working defaults the owner may still overrule.

- **Requests.** The roots and each parent's children are separate targets. A newer load of a target, a query change, an invalidation, suspension and disposal each retire the target's active request before aborting it. A response or failure is applied only while its request is still active, and an aborted load is never reported as an error. The coordinator receives a factory for abort controllers and uses no host globals.
- **Load state.** Each target reports idle, loading, loaded or error, keeps its last loaded items and the query they came from, and is marked stale when a fresh load is needed. A failed further page keeps the loaded items and is retried at the same cursor. Records the source repeats, or returns under their own descendant, are dropped and listed.
- **Queries.** Any query part the source does not declare (text, filter, sort or a page kind) is refused with `UnsupportedQueryError`. *Proposed:* a change of text, filter or sort marks every loaded result stale, so the roots and each expanded parent reload; a page change reloads only the roots.
- **Remote rows.** Rows are shown in the order the source returns them and are never re-sorted, re-filtered or counted. A remote page holds the resources the source returns as results, and Hielo does not mark remote rows as context; provider-supplied membership waits for the phase that needs it. Counts are shown only when the source declares them and the page reports them.

## Consequences

- Phase 1 defines the capability types; Phase 3 implements request lifecycle, cancellation and stale-response suppression.
- A loaded but incomplete subtree is reported as partial; search, sort and selection over it are scoped to what is loaded and say so.
