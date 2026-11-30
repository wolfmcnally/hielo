---
'@wolfmcnally/hielo': minor
---

ResourceTree gains inline create. Give it `create` (a `TreeCreate` with optional `validate(value, parent)` and `submit(parent, value)`, which resolves with the new resource's id) and call the tree's `startCreate(parent)` from the application's own button or action. A name field opens in place, first among the parent's children or first at the top level, or in place of an empty tree's empty state. Enter validates the name and calls `submit` once, for the parent chosen when the field opened. The field stays read-only until the command settles, then hands over to the new item, which the application publishes before resolving. Focus moves to the new item only if it was still in the field. A rejection keeps the field editable with its message, and Escape or leaving the field cancels it. Rename and create share one field, and while that field shows it is the tree's one Tab stop: in a rename, Shift+Tab from the field no longer stops on its own item.
