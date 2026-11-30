---
'@wolfmcnally/hielo': minor
---

Autosuggest: `enteredTextLabel` offers the typed text as the first option while the list is idle, unless the text is blank or exactly a supplied option's value; picking it keeps the text and calls `onselect` with `{ value, label }`. Autosuggest's `onselect` type no longer intersects the native input `select` event.
