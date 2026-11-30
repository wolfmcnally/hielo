# ADR-009: CSS Tokens, Theme Imports and Default Visual Style

**Status:** Proposed, 2026-11-23. Brief sections 3 and 13.

## Problem

Components need consistent, themable presentation in host applications that may use any CSS approach, without leaking styles into the host.

## Options

1. A utility framework such as Tailwind.
2. CSS-in-JS.
3. Semantic CSS custom properties with scoped component styles and an explicit stylesheet import.

## Decision

Option 3. Hielo defines vendor-neutral semantic tokens as CSS custom properties under a `--hielo-` prefix (for example `--hielo-color-surface`, `--hielo-color-text`, `--hielo-space-2`, `--hielo-row-height`) covering typography, foreground and background, borders, accent, focus ring, spacing, row height and density, radii, shadows and state colours. Component styles are scoped; the default theme is imported explicitly from `@wolfmcnally/hielo` and requires no global reset.

The default theme ships light and dark palettes, comfortable and compact density, visible focus, high-contrast and forced-colours support and reduced-motion handling. It is informed by Cloudscape's clarity and density but is visually Hielo's own: no AWS branding or console assets.

## Implemented

`@wolfmcnally/hielo/theme.css` (Phase 4). Choices marked *proposed* are working defaults the owner may overrule.

- **Variables.** Typography, surfaces, text, borders, accent, focus ring, state colours, spacing, control and row height, radii, overlay shadow, motion and colour scheme, all `--hielo-` custom properties. The stylesheet declares only properties and their media adjustments; it styles no element.
- **Switching.** *Proposed:* `data-hielo-theme="light" | "dark"` and `data-hielo-density="comfortable" | "compact"` apply to any subtree; without them the theme is light and the density comfortable, and the operating system's colour scheme is not followed automatically (a host maps `prefers-color-scheme` to the attribute).
- **Palette.** *Proposed:* Hielo's own, with an ice-blue accent. Palette values are literal colours so a test checks every pair as drawn: text at 4.5:1 on each surface, control borders, state colours and the focus ring at 3:1 or better, in both themes.
- **Preferences.** Forced colours map focus, borders and accent to system colours, with focus always drawn as an outline; `prefers-contrast: more` gives control borders the text colour and other borders the secondary text colour; reduced motion sets the motion duration to zero, and every transition and animation runs only while motion is allowed.
- **Token contract** (theme-token-contract). Every property `theme.css` declares is a public token; the [Theming](../../foundations/theming.md) catalog gives each one's purpose, accepted type, defaults per theme and density, scope and preference adjustments, and a test keeps it equal to the stylesheet. Tokens are theme-scoped, density-scoped or global; a theme or density boundary re-declares its own tokens, and an override that differs by theme belongs on the element carrying `data-hielo-theme`. Components' own custom properties are private and spelled `--_hielo-*`. There is no JavaScript theme API.
- **Stability.** *Proposed:* token names, scopes and accepted types freeze at 1.0.0 under ADR-012, and before it follow the 0.x preview rules; default values may be tuned while the contrast, focus, motion and target-size requirements hold; private properties carry no promise.

## Rationale

Custom properties work in every host, theme without rebuilding, and keep Hielo free of a CSS framework prerequisite.

## Consequences

- Phase 4 delivers the token layer and default theme.
- Consumers customize through tokens, class hooks and snippets, not by overriding internal selectors.
