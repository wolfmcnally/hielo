---
'@wolfmcnally/hielo': minor
---

ResourceTree acts on the whole selection from a selection menu. In multiple selection, when an action is placed `'both'` or `'bulk'` or `rearrange` is given, the tree's toolbar shows the selected count and a second Actions menu named "Actions for N selected". It acts on every selected item wherever focus is. Its actions receive the `scope: 'selection'` event ResourceTable's bulk menu sends: every selected id, the loaded records among them, and `complete`.
- **Snapshot:** the menu fixes the selection when it opens. Any change while it is open, even one that is put back, refuses every item until it is reopened. Invocation checks again. The menu holds while its action or move is pending.
- **Move…:** with `rearrange`, it moves the selection, leaving out resources inside a selected ancestor, in one `onMove` call. It is judged from the current query's records, shown or not, when offered and again at commit. It is refused when a selected resource is not loaded or is kept only from an earlier search.
- **Item menu (breaking):** it now always acts on its own item. Its Move…, Move up and Move down no longer follow the selection; dragging still does. Bulk-only actions stay out of it, and a tree with only bulk actions has no item menu.
- **Collections:** collections gain `currentRecords()`, the records of the current query, shown or not.
