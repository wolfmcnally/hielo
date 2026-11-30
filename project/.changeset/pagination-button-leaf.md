---
'@wolfmcnally/hielo': minor
---

Button gains `narrow` for short text such as page or step numbers: a square minimum and tighter padding, keeping a `noWrap` label inside its border. A Button marked `aria-disabled="true"` stays focusable and cancels its click, like one disabled with a reason. Pagination renders Previous, Next, its page numbers and the jump button as Buttons, with the current page in the accent colour on hover and while disabled; their look follows Button (weight, radius, focus offset and one disabled look). The jump control is a FormField with an Input: its error is the field message, announced politely, an empty `invalidMessage` shows the localized "Error", Go reads the field's current value, and a form reset clears its validation.
