---
'@wolfmcnally/hielo': minor
---

LiveRegion's supplied-content mode now pairs the content with a separate region, replacing the single live region described for the earlier supplied-content release note: the content is shown in place, and its plain text, with each element boundary as a word break, is written 100 ms after mount and after each change to a visually hidden live region that is present and empty from the first render, including server markup. Changes within that delay collapse to the last text, emptying the content clears the region and withdraws a waiting write, and the two elements render with no whitespace between them. `visuallyHidden` now hides the content natively and makes it inert, even under a class that sets a display, leaving only its text to reach the region; `tag` applies to both elements, and `class` applies to the content. Announcer mode is unchanged.
