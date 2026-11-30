# Architecture Decision Records

Each record states a problem, the options considered, the decision, its rationale and its consequences. Every record is **Proposed**: it becomes Accepted only when the project's owner accepts it, and until then later work treats it as the working contract and raises any disagreement against it rather than around it.

A decision separates what Hielo **inherits** from its project brief, which is restated so the record stands alone, from what the record **proposes** where the brief was silent or only directional. Only proposed choices are open for ruling; inherited semantics change only by revising the brief.

| Record | Decision | Status |
|---|---|---|
| [ADR-001](adr_001_monorepo_and_packages.md) | One pnpm monorepo publishing `@wolfmcnally/hielo-core` and `@wolfmcnally/hielo` in lockstep | Proposed |
| [ADR-002](adr_002_collection_engine_semantics.md) | Hielo owns a headless collection engine and the order of its transformations | Proposed |
| [ADR-003](adr_003_selection_defaults.md) | Selection modes, select-all scopes and retention across queries and pages | Proposed |
| [ADR-004](adr_004_provider_capabilities.md) | Sources declare capabilities; remote sources own their queries | Proposed |
| [ADR-005](adr_005_identity_and_hierarchy.md) | Stable namespaced identity, a parent-child graph and unknown children | Proposed |
| [ADR-006](adr_006_table_grid_treegrid_semantics.md) | Table, grid, treegrid and tree semantics chosen by interaction mode | Proposed |
| [ADR-007](adr_007_svelte_controller_contract.md) | An explicit Svelte 5 controller with documented controlled/uncontrolled precedence | Proposed |
| [ADR-008](adr_008_ui_library_dependencies.md) | Overlay, virtualizer and drag-and-drop dependencies deferred to narrow spikes | Proposed |
| [ADR-009](adr_009_tokens_and_themes.md) | Semantic CSS custom properties, explicit style import, light/dark and density | Proposed |
| [ADR-010](adr_010_mdbook_and_playground.md) | mdBook is the canonical manual; a separate Vite playground runs the examples | Proposed |
| [ADR-011](adr_011_license_and_provenance.md) | License recommendation, per-file provenance and the Cloudscape update strategy | Proposed |
| [ADR-012](adr_012_public_api_and_releases.md) | Narrow explicit exports and pre-1.0 compatibility guarantees | Proposed |

## Proposed choices awaiting a ruling

1. **Retention trigger** (ADR-003): the default `clearOnQueryChange` clears selection when the free text or the structured filter expression changes, and only then; page navigation keeps selected ids.
2. **Page select-all** (ADR-003): the default scope `page` means the selectable rows of the current *logical* page, whatever a viewport has mounted.
3. **Selection off by default** (ADR-003): a collection whose selection mode is omitted has mode `none`.
4. **Role choice by interaction** (ADR-006): a read-only flat table is a native table; grid navigation or editable cells make it a full `grid`; any hierarchical table is a `treegrid`, which takes precedence.
5. **Controlled props win** (ADR-007): a value a consumer passes as a controlled prop takes precedence over internal state.
6. **The project license** (ADR-011): decided by the owner on 2026-11-23: MIT.

One question is recorded without a proposal: what `selectAllScope: visible` means (ADR-003).
