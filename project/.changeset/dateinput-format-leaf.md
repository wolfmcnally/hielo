---
'@wolfmcnally/hielo': minor
---

DateInput takes `granularity="month"` to edit a month as `YYYY-MM`: a typed month commits normalized (`2026-3` becomes `2026-03`), reports through `onchange` (`''` when empty, `null` when not a month) and submits natively. Its default placeholder is the new locale catalogue entry `dates.monthFormat`. Day entry stays the default.
