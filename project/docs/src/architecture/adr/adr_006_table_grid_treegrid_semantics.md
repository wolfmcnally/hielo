# ADR-006: Table, Grid, Treegrid and Tree Semantics by Interaction Mode

**Status:** Proposed, 2026-11-23. Brief sections 10, 11 and 14.

## Problem

Assistive technology announces a native table, an ARIA grid, a treegrid and a tree differently, and each role promises a keyboard model. A composite role without its keyboard behaviour is worse than a plain table.

## Options

1. Always use native table markup and add keyboard handling ad hoc.
2. Always use `role=grid` or `role=treegrid`.
3. Choose the role from the component's interaction mode and deliver that role's full keyboard model with it.

## Decision

Option 3.

### Inherited semantics

- `ResourceTree` uses the WAI-ARIA tree view pattern: `tree`, `treeitem` and `group`, with `aria-level`, `aria-expanded` on expandable items, focus distinct from selection, arrow, Home and End navigation and typeahead.
- A plain data table uses native table markup; `treegrid` is used deliberately, never by default on every table.
- Keyboard maps are documented exactly for each component.

### Proposed choices

The role of a `ResourceTable` follows from its interaction mode, in this order of precedence:

1. **Hierarchical** (expandable rows): `treegrid`, with the treegrid keyboard model (row and cell navigation, expand and collapse by arrow keys, levels and set positions on rows). This applies whether or not cells are editable; editing happens inside the treegrid model.
2. **Flat with grid navigation or editable cells**: `grid`, always with the full grid keyboard model: a single tab stop, arrow, Page Up/Down, Home/End and Ctrl+Home/End navigation, and cell content that becomes interactive on Enter or F2. Hielo has no partial-grid mode.
3. **Flat and read-only**: a native `table`; interactive content inside cells is reached by ordinary tab order.

## Implemented foundations

Phase 4 delivers the shared pieces: `nextRovingIndex` and `createTypeahead` in `@wolfmcnally/hielo-core`, pure functions with no DOM, and `createRovingFocus` in `@wolfmcnally/hielo`, which keeps one item of a one-dimensional composite in the tab order. The menu is their first user. The grid and treegrid keyboard maps remain for Phases 5 and 6.

## Implemented grid (flat-resource-table phase)

`ResourceTable` follows the proposed choices: a read-only table is a native `<table>`; a table with an editable column, or with `keyboardNavigation`, is `role="grid"` with the full grid model. Choices marked *proposed* are working defaults the owner may still overrule.

- **Movement.** `nextGridCell` in `@wolfmcnally/hielo-core` gives the target of each key: arrows clamp without wrapping, Home and End stay in the row, Ctrl+Home and Ctrl+End go to the corners, and *proposed:* Page Up and Page Down move ten rows. The header row is row 1; row and column counts and indices describe the shown page, because a cursor source's total is unknown.
- **Two modes.** In navigation mode one cell is the grid's single tab stop and Tab leaves the grid. Enter or F2 enters the cell's content (or starts editing an editable cell): its controls rejoin the tab order, Tab and Shift+Tab cycle among them, and Escape returns to the cell. While focus is inside content, keys belong to the control, so text fields, resize handles and menus keep their own keys.
- **Focus by identity.** The active cell is remembered by row and column identity and restored after re-rendering only while the grid owned focus; when its row is gone, the same position is used.

## Implemented treegrid and tree (hierarchical-resource-tree phase)

Choices marked *proposed* are working defaults the owner may still overrule.

- **Treegrid.** `ResourceTable` with *proposed* `hierarchical` is `role="treegrid"`; the role is fixed when the table is created. Rows carry `aria-level`, `aria-posinset`, `aria-setsize` (-1 when the group may hold more) and `aria-expanded` on parents. Rows and cells are both focus targets (the WAI-ARIA treegrid pattern); *proposed:* the table lands on a row. On a row, Right expands a collapsed parent and otherwise enters the first cell; Left collapses an expanded parent and otherwise moves to the parent row; in a cell the grid model applies and Left from the first cell returns to the row. The treegrid model is its own module on the grid engine, which treats a row target as distinct from every cell.
- **Tree.** `ResourceTree` follows the WAI-ARIA tree view pattern: arrows, Home, End and typeahead; focus distinct from selection. *Proposed:* Enter activates, Space and Shift+Space select, F2 renames, and Shift+F10 or the context-menu key opens one Actions menu outside the tree for the active item, so items hold no tab-reachable controls and an item's name is its own label. A parent's open children are a group the item owns, rendered beside it rather than inside it.
- **Inherited grid limits.** Kept as documented in the Table Primitives chapter; hierarchy never nests tables.

## Virtualized views (virtualized-large-collections phase)

*Proposed*, 2026-11-24: working defaults the owner may overrule.

- **Virtualization implies the keyboard model.** A virtualized `ResourceTable` is a grid (flat) or a treegrid (hierarchical), never a native table: rows that are not rendered have no Tab stops, so only a model that moves over every row by key keeps them reachable. `aria-rowcount` counts every row and each rendered row keeps its `aria-rowindex`.
- **The tree keeps its group structure.** A virtualized `ResourceTree` renders each windowed item together with all its ancestors, so every rendered item sits in its parent's owned group, as the tree view pattern and brief section 11 require; an earlier proposal to render a flat sequence with only levels and positions was dropped because it loses that ownership.
- **Engines over logical rows.** The tree's keyboard model works on the displayed items by position; a virtualized table's grid and treegrid engines get its logical rows through a private context. A composition of the public primitives has none, and its engines read the rendered rows as before.
- **Spacers** that hold the height of absent rows are hidden from assistive technology and are never focus targets.

## Rationale

Cloudscape chooses roles with the same precedence (expandable, then keyboard navigation, then editable cells), but for editable cells without keyboard navigation it uses an internal variant that renders `role=grid` while behaving only partly like one. Hielo gives every `role=grid` the full grid model so the role never promises behaviour that is absent. For expandable rows Cloudscape always renders `role=treegrid` and turns grid keyboard navigation on by default, but lets a consumer turn it off; Hielo does not offer that switch, so a treegrid always has its keyboard model.

## Consequences

- Phase 4 builds the shared focus and roving-tabindex utilities; Phases 5 and 6 implement and document the keyboard maps.
- Automated accessibility scans support, but do not replace, manual keyboard and screen-reader audits.
