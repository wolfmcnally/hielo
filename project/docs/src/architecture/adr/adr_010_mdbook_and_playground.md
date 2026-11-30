# ADR-010: mdBook as the Canonical Manual, with a Separate Playground

**Status:** Proposed, 2026-11-23. Brief section 15.

## Problem

Hielo needs long-form, versioned documentation and runnable interactive examples, without two copies of each example drifting apart.

## Options

1. A SvelteKit documentation site that hosts both prose and live examples.
2. mdBook for the manual, with examples embedded as static code only.
3. mdBook as the canonical manual plus a separate Vite and Svelte playground for live examples, with manual snippets generated from the playground's own sources.

## Decision

The mdBook manual is the entry point for using Hielo. Its gallery links to one reference chapter for each public component. Each chapter opens with an embedded Svelte example and its copyable source. The book build compiles the same source it displays and reuses standalone playground examples where they fit. The Vite playground remains the development and browser-test harness, with stable routes for its broader scenarios.

TypeScript and Svelte snippets are verified by type checking, Svelte checking, tests and the playground build, not by `mdbook test`. Generated API reference is added only if its output is deterministic and mdBook-compatible.

## Implemented

Phase 4 adds the Foundations chapters and the playground's primitives page, with a stable route per example (`#/primitives/<example>`). The manual's publication guard refuses include directives and script markup, so chapters carry script-free excerpts and name the example's source file. A workspace test checks that every excerpt appears, line for line, in that source, so the manual cannot drift from the code the playground builds and the browser suite exercises.

Phase 9.2 adds the component dependency graphs ([Component Dependencies](../component_dependencies.md)). `./bin/component-graph` writes them into the manual as static SVG with linked lists beside them; it places the components with d3-force and routes the arrows with MSAGL's spline router, both at build time only. The two libraries are exact-pinned development dependencies of the workspace, installed from the npm registry with the lockfile's integrity hashes, and reach neither a published package nor the browser:

| Package | Version | License | Brings |
|---|---|---|---|
| `d3-force` | 3.0.0 | ISC | `d3-dispatch`, `d3-quadtree`, `d3-timer` 3.0.2 (ISC) |
| `@msagl/core` | 1.1.24 | MIT | `reliable-random` (Apache-2.0); `queue-typescript`, `stack-typescript`, `linked-list-typescript`, `typescript-string-operations` (MIT) |

The component graph script is declared in `book.toml` and admitted by name by the documentation checks. It adds tracing and zoom to the static drawings.

The manual build validates the Markdown inputs, renders mdBook, then runs the declared examples builder in the isolated output directory. The builder checks the gallery against the public export inventory, uses the component markers to find the reference pages, and adds the compiled Svelte bundle. The final checks cover the resulting links and assets. Without JavaScript, the gallery links, reference text, and default example source remain available.

## Rationale

The manual stays fast, reviewable Markdown; examples stay real code that is compiled and run.

## Consequences

- Each behavioural decision with cross-component effects is an ADR or a focused concept chapter.
- The gate checks the manual's links and anchors on every change.
