---
'@wolfmcnally/hielo': minor
---

Adds `SpaceBetween`, `Box` and `Grid`, on the spacing steps and the `--hielo-grid-column-min` token, and `@wolfmcnally/hielo/layout.css`, whose classes a page that Svelte does not render can use directly. SpaceBetween spaces its children without wrapping them, Box renders only non-landmark elements, and Grid reflows from its own width. The table's and tree's toolbar, alert and footer rows now use these classes, with unchanged spacing.
