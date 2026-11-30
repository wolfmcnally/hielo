---
'@wolfmcnally/hielo': minor
---

Slider: add `readonly`. A read-only slider stays focusable and submitted, exposes `aria-readonly`, and holds its value against keyboard, pointer and assistive-technology changes, which stop at the range; its bound value and a form reset still change it, and `disabled` takes precedence.
