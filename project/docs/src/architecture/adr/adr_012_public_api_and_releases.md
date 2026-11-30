# ADR-012: Public API, Exports and Compatibility Guarantees

**Status:** Proposed, 2026-11-23. Brief sections 5, 6 and 17.

## Problem

Whatever a package exports becomes something consumers depend on. Exposing folder structure or internals early turns every refactor into a breaking change.

## Options

1. Export every module path.
2. One root entry point per package, adding subpaths only when they measurably help code splitting.
3. Per-component packages.

## Decision

Option 2. Each package exposes explicit, typed, tree-shakeable entry points; internal modules are never exported, and `@wolfmcnally/hielo` uses only documented `@wolfmcnally/hielo-core` exports. Subpaths such as `@wolfmcnally/hielo/table` are added only when they improve code splitting and are then part of the public API. Both packages publish ESM with type declarations and accurate `sideEffects` metadata. `@wolfmcnally/hielo-core` is framework-neutral and has no Svelte dependency of any kind. `@wolfmcnally/hielo` additionally declares Svelte as a peer dependency and provides the explicit stylesheet entry, with `sideEffects` preserving its CSS.

The first public release is the preview 0.1.0, the completion of the whole plan rather than an alpha or beta tag. Releases stay 0.x previews, in which a minor version may break compatibility and a patch is only a compatible fix, until a shipped downstream application relies on Hielo; the next release is then 1.0.0, from which standard semantic versioning applies. Every change is recorded in the changelog, and the manual's Versioning chapter is the policy.

## Rationale

A narrow surface keeps internal reorganization cheap while the contracts settle, and makes the eventual freeze reviewable.

## Consequences

- Package tarballs are smoke-tested in a separate Svelte host before the first public release.
- The release checks that no React, React DOM or Cloudscape package is in any published runtime dependency graph.
