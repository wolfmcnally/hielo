# ADR-001: One Monorepo, Two Packages, Coordinated Versions

**Status:** Proposed, 2026-11-23. Brief sections 3, 5 and 6.

## Problem

Hielo needs a framework-neutral collection engine and Svelte components that change together while the contracts between them are young, without publishing boundaries that cost more than they protect.

## Options

1. One repository and one package containing both engine and components.
2. One pnpm workspace publishing `@wolfmcnally/hielo-core` and `@wolfmcnally/hielo`, versioned in lockstep.
3. Separate repositories per package, versioned independently.

## Decision

Option 2. The workspace holds `packages/core` (`@wolfmcnally/hielo-core`, standard TypeScript only), `packages/svelte` (`@wolfmcnally/hielo`, Svelte 5 as a peer dependency, `@wolfmcnally/hielo-core` as a dependency) and the private `apps/playground`. Both packages carry the same version and are released together through Changesets. Themes ship inside `@wolfmcnally/hielo` until a non-Svelte consumer or an independent theme release justifies `@hielo/themes`. No build orchestrator (Nx, Turborepo) is adopted until the build graph demands one.

Neither publishable package may have `react`, `react-dom` or any `@cloudscape-design/*` package in its production dependency graph. The repository gate enforces this with a dependency-graph check. It refuses unless the installed tree was installed from the current lockfile and the manifests agree with that lockfile; it then walks `dependencies`, `optionalDependencies` and `peerDependencies` transitively and refuses a forbidden name whether declared, aliased or installed under another name. A forbidden declaration refuses even where another field shadows it, which is deliberately stricter than the package manager's own precedence. Any dependency it cannot resolve fails the check, except an absent peer its declarer marks optional; a forbidden name in such a peer still refuses.

## Rationale

The engine/UI split is the boundary the brief cares about: `@wolfmcnally/hielo-core` must never import Svelte, the DOM or browser globals. A single package would blur it; separate repositories would make every contract change a two-release dance while the contracts are still moving. Lockstep versions remove a compatibility matrix nobody needs yet.

## Consequences

- A change touching both packages lands atomically and is released once.
- Inside the workspace, packages resolve each other's public entry points to source, so tests and the playground need no build step.
- Independent versioning stays possible later without renaming anything.
- Adding a React-based reference fixture is allowed only outside the publishable packages' production graph; the gate refuses anything else.
