# Slider

A native range input labelled and described by its [FormField](form_field.md), with the current value shown beside it.

<!-- hielo:component Slider -->

<!-- hielo:graph begin one-hop Slider -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Slider">
<div class="cg-viewport" aria-label="Slider: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="Slider: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Slider-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Slider" data-users="" data-uses="" role="img" aria-label="This component: Slider, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Slider</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 122" width="272" height="122" role="group" aria-label="Slider: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Slider-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Slider" data-users="" data-uses="" role="img" aria-label="This component: Slider, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Slider</tspan></text></g></g></svg>
</div>
<figcaption>Slider, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/forms` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Slider } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `value` | `number` | `min` | Bindable. Kept on a step within the range, as the native range keeps it. |
| `min`, `max`, `step` | `number` | `0`, `100`, `1` | The range. |
| `name` | `string` | none | Form submission. |
| `disabled` | `boolean` | `false` | Natively disabled. |
| `readonly` | `boolean` | `false` | Shows the value without letting the user change it. The slider stays focusable and its value is submitted. |
| `formatValue` | `(value: number) => string` | localized number | Formats the settled value for the visible output and the slider’s accessible value text. |
| `referenceText` | `string` | none | Optional static guidance shown below the slider and appended to its accessible description. |
| `referenceValues` | `readonly { value: number; label?: string }[]` | none | Marks values along the track with a localized number and an optional label. |
| `tickMarks` | `boolean` | `false` | Draws a tick mark at each reachable step. |
| `hideFillLine` | `boolean` | `false` | Shows a uniform track with a visible thumb. Tick marks remain visible when enabled. |
| `onchange` | `(value: number) => void` | none | Called when the user commits a new value. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<FormField
  label={copy('retention', 'Retention (days)')}
  description={copy('weeks', 'In whole weeks.')}
>
  <Slider name="retention" min={1} max={365} step={7} bind:value={retention} />
</FormField>
```

The complete example is `project/apps/playground/src/primitives/FormExample.svelte`.

Use `formatValue` to add units or describe what a step means. The formatter does not change the bound number, the numeric change callback, or the native form value.

In Chromium the native thumb travels between equal insets at the two ends of the range, with the midpoint at the centre. Right-to-left layout mirrors the endpoints. Pointer input, stepping, ticks and submission still use the native range.

A read-only slider stays enabled, so Tab reaches it and the form submits its value, and it exposes `aria-readonly`. When the keyboard, a pointer or an assistive technology tries to move it, the slider puts its value back and stops that `input` and `change` at the range, so neither `onchange` nor a listener on the form or any other ancestor's bubbling phase sees them; a capturing listener on an ancestor runs first and can still see the attempt. The bound value and a form reset still change it. Say why the value is fixed in the field's description: whether an assistive technology announces a slider as read-only varies. A native range has no read-only state of its own, so the slider needs scripts to hold its value: before the page's scripts run the browser still lets the user move it, and hydration then puts back the bound value.

For example, set `referenceText="7 days is short-term; 90 days is archival."` to explain what particular values mean. The guidance appears below the control and does not add positional labels or snapping; for marks on the track, use `tickMarks`. Blank or omitted guidance adds no description.

Set `tickMarks` to mark every value the slider can take: `min`, each step after it, and the last step at or below `max`. The filled track uses the browser's marks from a native list of those values, so they look different in each engine: short lines below the track in Chromium and Firefox, dots inside the track in WebKit. With `hideFillLine`, the uniform track draws its marks below the line while keeping the same native list. They carry no labels, and the keyboard, the pointer and the submitted value behave exactly as without them, because every mark sits on a step. The slider draws one mark per step, so tick marks suit coarse steps: a range of 0 to 1000 in steps of 1 gives the browser 1,001 marks, which can overlap, since the browser places them. Above 1,001 marks, or on a range whose steps cannot be stated exactly (a step that is not positive, a minimum not below the maximum, a `min` or `step` that is written with an exponent, such as `1e-7`, or values too large to count exactly), the slider draws no marks and otherwise behaves as without `tickMarks`. The policy form's replica slider shows them. The client-mounted Forms example also enables `hideFillLine`:

```svelte
      readonly={storageLocked}
      tickMarks
      hideFillLine={hideReplicaFill}
      referenceValues={showReplicaReferences ? replicaReferences : undefined}
```

In **Ticks and reference**, use the arrow keys to move in steps of two. The planning target at 6 is a reference between steps. Toggle **Hide track fill** to compare the two track styles with the same ticks. End stops at 9, the last reachable step.

When server-rendering with both options enabled, the track and ticks use inline styling for the step spacing. A content security policy that blocks inline style attributes prevents that track and tick paint.

Pass `referenceValues` to show specific points along the range. Each mark includes the localized number and, when supplied, its label. The slider ignores nonfinite and out-of-range values and keeps the first label for a duplicate value. Marks are static guidance. They can sit between steps, leave the keyboard and pointer behavior intact, and contribute their text to the slider’s accessible description.

When there is little room below the slider, the text wraps into a compact list while the marks stay in place. On a wider track, tightly spaced references or long labels can still shorten the displayed text. The full text is available in the accessible description and on pointer hover. If a content security policy blocks inline styles, the labels remain in order and the proportional marks are hidden.

## Keyboard

When the slider is editable:

| Key | Action |
|---|---|
| Arrow keys | Move one step. |
| Home, End | Move to the first or last step. |
| Page Up, Page Down | Move by a larger amount, as the browser does. |

## Edge cases

- A value off the step or outside the range settles on the nearest step within it, so the shown value, the thumb and the submitted value always agree: in the example, 30 days from a minimum of 1 in steps of 7 settles to 29.
- A form reset returns it to the value it started with.
- An editable slider moved before the page's scripts run keeps the move once they do.
- `disabled` takes precedence over `readonly`: the slider is natively disabled and not announced as read-only.
