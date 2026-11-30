# Focus utilities

The helpers Hielo's composites are built on, for building your own: roving focus for lists and toolbars, and focus capture and restoration.

## Import

```ts
import { captureFocus, createRovingFocus, firstFocusable } from '@wolfmcnally/hielo';
import { createTypeahead, nextRovingIndex } from '@wolfmcnally/hielo-core';
```

## createRovingFocus

Keeps exactly one item of a one-dimensional composite in the tab order and moves focus between items with the keyboard.

```ts
const roving = createRovingFocus({ selector: '[role="option"]', orientation: 'vertical', typeahead: true });
```

```svelte
<div role="listbox" aria-label="Regions" {@attach roving.attach}>
  <div role="option" aria-selected="false">Europe</div>
  <div role="option" aria-selected="false">Asia</div>
</div>
```

| Option | Default | Meaning |
|---|---|---|
| `selector` | required | Selects the items inside the attached element, in order. |
| `orientation` | `'vertical'` | Which arrow keys move. |
| `wrap` | `true` | Continue from the other end. |
| `skipDisabled` | `false` | Pass over `aria-disabled="true"` items. |
| `typeahead` | `false` | Move to the next item starting with the typed characters. |

`focusFirst({ skipDisabled? })` and `focusLast(...)` focus an end item and return whether anything took focus.

| Key | Action |
|---|---|
| Arrow keys on the axis | Next or previous item. |
| Home, End | First or last item. |
| Characters | Typeahead, when enabled. |

## captureFocus and firstFocusable

`captureFocus()` remembers the focused element; its `restore(fallback?)` focuses that element again when it is still on the page and focusable, otherwise `fallback`. `firstFocusable(container)` returns the first element inside `container` that Tab would reach.

## Core logic

`nextRovingIndex` and `createTypeahead` in `@wolfmcnally/hielo-core` hold the same decisions as pure functions, without the DOM, for composites rendered by other means. The grid and treegrid keyboard models of the table and tree build on them (ADR-006).
