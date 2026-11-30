---
'@wolfmcnally/hielo-core': minor
'@wolfmcnally/hielo': minor
---

Add the property filter. `PropertyFilter` builds filter tokens from a property, an operator and a value, typed or chosen from its suggestions by keyboard or pointer, joined by one "and" or "or"; `ResourceTable` shows it for `filters`. `FilterChips` becomes its token list, with tokens edited in place, read-only tokens for comparisons it cannot show, and the join; its Add filter popover is removed. `FilterProperty` (now with `FilterOption`) gains `loadOptions` for suggested values of a text property. `@wolfmcnally/hielo-core`'s `chipsToFilter` takes a join, and `filterToChips` returns `FilterTokens` (the chips and their `FilterJoin`), reading an OR of comparisons as tokens.
