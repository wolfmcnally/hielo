---
'@wolfmcnally/hielo': minor
---

Dialog can refuse or redirect a dismissal. While `dismissDisabledReason` is set, Escape, the close button and a backdrop click all leave the dialog open and report nothing; the close button stays focusable, is disabled, and shows the reason. `onDismissRequest` is asked before each allowed dismissal, with its reason; calling `request.preventDefault()` keeps the dialog open, so the caller can confirm first and then close by setting `open` to false. A dialog with either prop handles Escape itself, so a held or repeated Escape cannot close it, and it leaves Escape to an open popover, a nested dialog, a search field with text, or text composition. Closing by setting `open` to false is never refused, and `requestClose()` follows the Escape route. Dialogs with neither prop behave exactly as before. A new `DismissRequest` type is exported.
