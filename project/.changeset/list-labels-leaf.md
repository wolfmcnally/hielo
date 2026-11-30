---
'@wolfmcnally/hielo': minor
---

List can take its items as data: `items`, a `key` for each item's identity, and `content`, `secondary`, `icon` and `actions` snippets of the item. Each item stays a native `li` and keeps its marker; its icon is decorative and hidden from assistive technology, its actions sit at the end of the content row and wrap beneath it when they do not fit, and its secondary content sits below. A region an item leaves empty takes no space. The stylesheet path gets the same layout through the `hielo-list-item` classes. Lists of the application's own `li` elements are unchanged.
