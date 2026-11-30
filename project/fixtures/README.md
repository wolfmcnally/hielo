# Acceptance fixtures

Hand-written datasets and vectors that the collection engine's contract tests run against. `tests/fixtures.test.mjs` checks that they are internally consistent: unique ids, existing parents, no cycles, no dangling references and correct depths. `packages/core/test/hierarchical-pagination.test.ts` and `selection.test.ts` check that the engine produces every expected result.

| File                           | Contract                                                                                                                                     | Consumed from                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `flat-resources.json`          | ADR-005: a flat collection of roots whose display names repeat while identities do not                                                       | Phase 1 (resource model)        |
| `object-tree.json`             | ADR-005: namespaced S3-like identities, a folder-marker object distinct from its prefix, an empty prefix and a prefix with unloaded children | Phase 1 (resource model)        |
| `hierarchical-pagination.json` | ADR-002: root-based pages, sibling-local stable sorting, ancestor-retaining filtering, search-derived expansion and its restoration          | Phase 2 (collection algorithms) |
| `selection.json`               | ADR-003: selection defaults, select-all scope, retention, disabled rows, single mode and opt-in cascade                                      | Phase 2 (collection algorithms) |
