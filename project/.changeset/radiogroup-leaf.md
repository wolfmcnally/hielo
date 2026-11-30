---
'@wolfmcnally/hielo': minor
---

RadioGroup gains `readonly`, which keeps the chosen radio focusable and submitted while every other radio is unavailable, exposes `aria-readonly` and drops `required`, and `ariaControls`, which sets `aria-controls` on the group.
