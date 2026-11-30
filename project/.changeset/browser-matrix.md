---
'@wolfmcnally/hielo': patch
---

Fixes found by running the browser suite in Playwright's Firefox and WebKit as well as Chromium. A menu closes when its trigger is clicked again in WebKit; a table that scrolls sideways always joins the tab order and scrolls itself with the arrow, Page and Home and End keys when it has focus; the focus ring shows in Firefox when the arrow keys move focus after a click; Shift+Space selects a range in Firefox. In every browser, a menu or popover opened from the keyboard for an element scrolled out of view brings it back into view, so it no longer opens out of sight with focus inside it.
