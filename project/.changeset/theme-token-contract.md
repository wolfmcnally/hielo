---
'@wolfmcnally/hielo': patch
---

The theme's custom properties are now a documented public contract: the Theming page catalogs every token with its purpose, type, defaults per theme and density, scope and preference adjustments, and explains how to override tokens for one region in both themes. Components' internal properties are renamed `--_hielo-*`. Tree error messages use the error colour, the expand arrow follows `--hielo-motion-duration`, button transitions no longer run under reduced motion whatever the duration, inset focus rings follow `--hielo-focus-ring-width`, drag grips follow `--hielo-target-min`, and the floating drag label keeps its region's theme.
