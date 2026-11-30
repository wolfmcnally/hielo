---
'@wolfmcnally/hielo': minor
---

TruncatedText accepts authored inline content as `children` in place of `text`. The content is cut short with an ellipsis on one line like a string, and while it is cut short it is a tab stop whose tooltip repeats the content. Children are rendered twice, so they must be passive inline formatting: no ids, nothing interactive or focusable, no live regions. TruncatedText is now remeasured on any change inside its content.
