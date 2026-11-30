# ADR-008: Overlay, Virtualizer and Drag-and-Drop Dependencies

**Status:** Proposed, 2026-11-23: **deferred to a narrow spike in the phase that first needs each dependency.** Brief sections 3 and 6.

## Problem

Positioning floating elements, measuring virtual scroll geometry and accessible drag-and-drop are commodity problems that are expensive to rebuild well. Choosing libraries before the components that use them exist would be choosing blind.

## Options

| Need | Candidates | First needed |
|---|---|---|
| Overlay positioning (menus, popovers, tooltips) | `@floating-ui/dom`; own positioning | Phase 4 (primitives) |
| Row and tree virtualization | `@tanstack/virtual-core`; own virtualizer | Phase 7 (scale) |
| Drag, reorder and reparent | a framework-neutral DnD utility; own pointer and keyboard handling | Phase 7 |
| Svelte primitives | Bits UI as a reference or selective dependency; own primitives | Phase 4 |

## Decision

No dependency is chosen now. Each choice is made by a narrow spike in the phase that first needs it, recorded as an amendment to this record, against these criteria: license compatible with the project's, maintained and stable API, ESM and SSR behaviour, bundle impact, keyboard and pointer accessibility, and whether it lives at the UI boundary rather than in `@wolfmcnally/hielo-core`.

## Amendment: overlays and Svelte primitives (Phase 4 spike)

*Proposed*, 2026-11-24: a reversible working default the owner may overrule.

- **Overlay positioning: own code, no dependency.** `@floating-ui/dom` meets the criteria on its published documentation: MIT licence, active maintenance, a stable API, ESM, safe to import during server rendering and small. Hielo's need is narrower: one panel anchored to one trigger, placed below or above, shifted to stay in the viewport and limited to the room available. Menus and popovers use the HTML `popover` attribute and dialogs the native `<dialog>` element, which provide the top layer, light dismiss and modal inertness, so placement is plain viewport geometry: one internal function of under a hundred lines, unit tested and exercised in the browser suite. Revisit when submenus, tooltips on arbitrary elements or virtualized scroll containers need more.
- **Svelte primitives: Bits UI as a reference only.** Adopting its components would make Hielo's primitives a wrapper that owns neither markup nor styling; its documented keyboard behaviour was a reference alongside the WAI-ARIA Authoring Practices.
- **Browser support.** Tested automatically in the engines of the locked Playwright 1.65.1, Chromium 159, Firefox 159 and WebKit 27.2, on macOS and Linux (see the [Accessibility Report](../accessibility_report.md)); WebKit is Safari's engine, not Safari. The support target remains the browsers with `popover` and `<dialog>`: Chrome and Edge 114, Firefox 125 and Safari 17 and later, targeted from their published support, not tested at those versions.
- **What the spike did and did not establish.** It installed the pinned Playwright's Chromium and confirmed both platform features there, then the primitives were built and tested on them. It did not measure bundle size against Floating UI or test other engines.

## Amendment: row and tree virtualization (virtualized-large-collections spike)

*Proposed*, 2026-11-24: a reversible working default the owner may overrule.

- **Virtualizer: `@tanstack/virtual-core` 3.19.13, exact.** Against the criteria: MIT licence; released steadily (several patch releases in the month before adoption); no dependencies; its only browser-global access is guarded, so it imports during server rendering; it lives only in `@wolfmcnally/hielo`, behind one private adapter (`virtual/row-window.svelte.ts`), never in `@wolfmcnally/hielo-core`. It keeps any set of rows rendered through a custom range (the focused row, an open editor), keys measurements by row identity, and offsets a list that starts below a table header.
- **Bundle impact, measured.** The five exports the adapter uses, built alone and minified, are 44.6 KB, 11.5 KB gzipped. The playground's whole built JavaScript went from 75.6 KB to 90.4 KB gzipped across the phase, which also added the large-collections page, its fixtures, the adapter and the expansion planner.
- **What the adapter depends on.** Besides the documented options and `getVirtualIndexes`, `scrollToIndex`, `measureElement` and `getTotalSize`, the adapter calls the framework-adapter lifecycle methods `_didMount` and `_willUpdate` and reads `measurementsCache`, as the library's own framework adapters do. These are not promised as stable, so the exact pin stays and an upgrade is checked by the browser and performance suites; the adapter is the only file to change if they move.
- **Keyboard and pointer.** Hielo owns both: the adapter only computes which rows render and where. Keyboard reach across absent rows comes from Hielo's row models (ADR-006); pointer scrolling is the browser's.
- **Own code was the alternative.** Fixed-height windowing is a hundred lines, but measured variable heights, scroll correction while rows are measured and identity-keyed measurement are what the library adds, and they are the parts that are expensive to get right.

## Amendment: dragging to rearrange (sticky-reorder-touch spike)

*Proposed*, 2026-11-24: a reversible working default the owner may overrule.

- **Own code on Pointer Events; no drag-and-drop library.** Two candidates were read from their published npm packages and documentation at those versions: `@atlaskit/pragmatic-drag-and-drop` 4.0.0 (Apache-2.0) and `@dnd-kit/dom` 0.5.3 (MIT). Against this record's criteria:

  | Criterion | `@atlaskit/pragmatic-drag-and-drop` 4.0.0 | `@dnd-kit/dom` 0.5.3 | Own Pointer Events layer |
  |---|---|---|---|
  | Licence | Apache-2.0: compatible | MIT: compatible | the project's own |
  | Maintained, stable API | 4.x, released steadily | before 1.0: the API may change in any minor release | owned |
  | ESM and server import | ESM; not measured on the server | ESM; not measured on the server | no browser access until a gesture starts |
  | Bundle impact | not measured | not measured, plus five internal packages | about three hundred lines, no dependency |
  | Mechanism | the platform's HTML drag events (`dragstart`, `dragover`, `drop`) | pointer events | pointer events |
  | Touch pan and held touch | HTML drag on touch is the platform's own gesture, which the page does not control: not measured | pointer sensor; activation on touch not measured | grip only, `touch-action: none` there; every other touch pans; long press stays the platform's context menu (measured in Chromium touch emulation) |
  | Keyboard | no keyboard dragging in the package; the application builds its own path | not established for `@dnd-kit/dom` | keyboard dragging in Preferences; built-in Move…, Move up and Move down in the tree and treegrid |
  | Feedback during a drag | the platform's drag preview is a bitmap captured when the drag starts (a custom preview too), so it cannot show a refusal that arises during the drag | page-rendered overlay | page-rendered label showing the target's refusal; live announcements |
  | Virtual rows and auto-scroll | auto-scroll as a separate package; hit testing of rows rendered during the drag not measured | not measured | target re-tested after every auto-scrolled frame (measured on the 60,000-item tree) |

  The disqualifiers were the platform-controlled touch gesture and fixed drag preview of the first (Hielo needs a grip that leaves row panning alone and feedback that changes during the drag), and the pre-1.0 status of the second, whose remaining benefits did not outweigh a dependency for three uses. Entries marked "not measured" were not needed to decide and remain open if the choice is revisited.
- **What the owned layer is.** One private module (`drag/drag.svelte.ts`) used by the preferences column list, the tree and the hierarchical table: one primary pointer, a 4-pixel threshold for a mouse or pen, a grip with `touch-action: none` for touch so every other touch still pans, pointer capture, a hit test by the document's own point lookup, zones from what the target accepts, auto-scroll near the region's edges with the target re-tested after each scrolled frame, Escape and lost capture to cancel, and announcements. Keyboard dragging is a pure step function. It is about three hundred lines, with no dependency.
- **What the views keep.** Which items exist, which zones each accepts, why a target is refused and what a drop does stay with the component, through the shared move rules (`hierarchy/rearrange.ts`), so dragging and the Move dialog cannot disagree.
- **What the spike did and did not establish.** It read both libraries' published packages and documentation and built the owned layer against Chromium with mouse and emulated touch. It did not test other engines or a physical touch device.

## Rationale

The brief favours narrow maintained dependencies for commodity work and owned code for Hielo's semantics. Which side of that line each need falls on is an evidence question.

## Consequences

- Until a spike decides, no candidate is added to any manifest.
- Whatever is chosen stays out of `@wolfmcnally/hielo-core` and passes the dependency-graph check (ADR-001).
