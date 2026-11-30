# Dependency Layers

Hielo's components depend on one another in one direction only. The rule is about the imports in the production code, not about a diagram: a drawing of layers proves nothing unless the code's imports agree with it.

## The rule

- **Acyclic at every level.** The value imports of the production sources form no cycle between packages, between component areas, or between modules. `@wolfmcnally/hielo-core` never imports the Svelte package.
- **Shared behaviour moves down.** When two components need the same behaviour, it becomes a lower, neutral private module that both import. Neither imports the other, and the shared module imports neither.
- **Composites depend downward.** A composite imports its parts and the contracts beneath them; a part never imports its composite. `ResourceTable` imports the table primitives and the table contracts; no primitive imports `ResourceTable` or a feature controller.
- **Surfaces below controls.** Positioning, the anchored surface and dismissal sit beneath `Tooltip`, `Popover`, `Menu` and dropdowns, and depend on none of them. Error fallback (`ErrorBoundary`) is separate from every control.
- **Spacing below everything that spaces.** `layout`, which holds `SpaceBetween`, `Box`, `Grid` and their classes, imports no other component area; the table and tree import it for their toolbar rows, and nothing in it imports them.
- **Layout coordination below layout.** The contract for page regions, available width and resize ownership sits beneath the drawer, split panel, breadcrumbs and any later application shell, so none of them imports another.

[Component Dependencies](component_dependencies.md) draws the imports between components, generated from the same analysis.

Cloudscape's own component graph is a reference for which parts a component needs, verified per component at the examined revision; it is not Hielo's dependency graph.

## How it is checked

`project/scripts/check-module-graph.mjs` runs in the lint gate's dependency step, after the production-dependency check (the workspace `check-deps` script). It builds the value-import graph of both packages' production sources, `packages/core/src` and `packages/svelte/src/lib`, leaving out tests. An edge is an import that evaluates its module in the shipped code, decided by each source format's compiler: in TypeScript only `import type` and `export type` are erased, so `import { type A } from` still counts, because it is emitted as `import {} from`; in a component's script Svelte also erases an import or re-export whose every name is a type. Re-exports, bare imports and `import()` with a literal specifier count, in scripts and in component markup; an `import()` whose target cannot be known is refused. Workspace aliases resolve through the base tsconfig's paths, and relative specifiers as the bundler resolves them (a `.js` specifier to its `.ts` source, an extensionless one to its module or directory index); an `@hielo/` or relative specifier that names no production source is refused.

The check refuses any module cycle, any import from `@wolfmcnally/hielo-core` into the Svelte package, and any cycle between directories: every source directory is a component area, so a cycle between directories is a layer violation even when no module cycle closes it (a proposed choice, recorded with the table-composition-primitives phase). It prints the directories' dependencies from the bottom up, and reports directory cycles in their own section, after the module graph. A cycle is fixed by moving the shared part down, never by suppressing the import that closes it.

## Measured graph

On 2026-11-24, after the spacing-box-grid phase, the check reads 93 production modules with 231 value imports, no module cycle and no directory cycle. From the bottom: in core, `filter`, `model`, `keyboard`, `page` and `preferences` (on nothing), then `sort`, `selection` and `remote` (each on `filter`), then `collection` (on `filter`, `model` and `sort`), all gathered by the package root; in the Svelte package, `layout`, `locale`, `overlay`, `actions`, `drag`, `query` and `virtual` (on nothing), then `a11y`, `state`, `table/base` and `views` (each on core), then `primitives` (on `a11y`, `locale` and `overlay`), then `hierarchy` (on core, `drag` and `primitives`), then `tree` (on `hierarchy`, `actions`, `state`, `primitives`, `a11y`, `layout`, `locale`, `query`, `views`, `virtual` and core), then `table` (on the same areas plus `drag`, `table/base` and `tree`), then the package root.

## Table primitives and Cloudscape's atomic components

`ResourceTable` is composed from public building blocks, `TableRoot`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell` and `TableBodyCell`, which are Hielo's own counterpart to Cloudscape's [table atomic components](https://cloudscape.design/components/table-atomic-components/) on its native markup and accessibility contracts (see [Table Primitives](../table/composition.md)). They live in `table/base`, with the private table contracts (column width bounds and the table and section context) and the grid keyboard model, beneath `ResourceTable` and its feature parts in `table`; nothing in `table/base` imports `table`. The native table, the grid and the treegrid keep distinct keyboard models.
