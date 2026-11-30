---
'@wolfmcnally/hielo': minor
---

RadioGroup takes `ariaLabel`, a nonblank name for a standalone group with no visible caption, outside any FormField. The name is checked whenever it changes: a standalone group whose name becomes blank or is removed, or a group inside a FormField given an `ariaLabel`, refuses to render. Default output is unchanged.
