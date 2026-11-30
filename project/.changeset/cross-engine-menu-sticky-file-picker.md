---
'@wolfmcnally/hielo': patch
---

Fix three behaviours in Firefox and Safari. A right click now opens a table row's or tree item's Actions menu and leaves it open: the menu opened on the press and the release of the same click closed it. A sticky `Container` header nested inside another sticky `Container` with `stickyHeaderOffset` now pins at its own offset in Safari instead of its ancestor's. A `ButtonGroup` file-picker item now opens the file chooser in Safari.
