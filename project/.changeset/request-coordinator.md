---
'@wolfmcnally/hielo-core': minor
---

Add the remote request coordinator: `createRequestCoordinator` with per-target generations that retire superseded loads, cancellation through an injected abort-controller factory, per-node load and error state with query provenance, stale marking and invalidation, cursor continuations, refusal of undeclared query parts (`checkQuery`, `UnsupportedQueryError`), and `projectLoaded` for loaded remote rows in source order.
