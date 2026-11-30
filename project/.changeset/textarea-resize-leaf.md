---
'@wolfmcnally/hielo': minor
---

Textarea's `resize` also accepts `'horizontal'` and `'both'`. They start at the native `cols` width rather than the field's full width and let the user drag the width (and, for `'both'`, the height). No Textarea is ever wider than its container: a drag past the field stops at its edge, and a size the user dragged persists across `resize` changes within that cap.
