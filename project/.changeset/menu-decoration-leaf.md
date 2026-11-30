---
'@wolfmcnally/hielo': minor
---

Menu and Menubar items can show a decorative `icon` (a glyph name) or colour `swatch` before their text, and display-only `shortcut` text such as "Ctrl+Z" after it. Neither is part of the item's accessible name or its typeahead match. The shortcut ends the item's accessible description, and the application binds the key. A checkbox or radio item keeps its check first. A long shortcut wraps within 40% of the space beside the check and icon, and a long label wraps rather than run under it. Items without decoration render the same DOM as before.
