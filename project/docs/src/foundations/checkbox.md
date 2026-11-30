# Checkbox

A native checkbox with a visible label, an optional description, and a mixed state for "some selected".

<!-- hielo:component Checkbox -->

<!-- hielo:graph begin one-hop Checkbox -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Checkbox">
<div class="cg-viewport" aria-label="Checkbox: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="Checkbox: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Checkbox-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="TablePreferences" data-to="Checkbox" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-Checkbox-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="TablePreferences" data-users="Cards ResourceTable" data-uses="Button Checkbox Dialog Icon LiveRegion" href="../table/table_preferences.md" aria-label="TablePreferences, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">TablePreferences</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Checkbox" data-users="TablePreferences" data-uses="" role="img" aria-label="This component: Checkbox, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">Checkbox</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 292" width="272" height="292" role="group" aria-label="Checkbox: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Checkbox-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="303">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="TablePreferences" data-to="Checkbox" d="M155.9,110 L116.1,158" marker-end="url(#cg-arrow-one-hop-Checkbox-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="TablePreferences" data-users="Cards ResourceTable" data-uses="Button Checkbox Dialog Icon LiveRegion" href="../table/table_preferences.md" aria-label="TablePreferences, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Table</tspan><tspan x="190" dy="20">Prefer-</tspan><tspan x="190" dy="20">ences</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Checkbox" data-users="TablePreferences" data-uses="" role="img" aria-label="This component: Checkbox, public component, implemented"><rect class="cg-box" x="36" y="158" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="48" cy="169" r="4"/><text class="cg-name" x="82" y="187"><tspan x="82">Checkbox</tspan></text></g></g></svg>
</div>
<figcaption>Checkbox, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [TablePreferences](../table/table_preferences.md).
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/checkbox` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Checkbox } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `checked` | `boolean` | `false` | Bindable. |
| `indeterminate` | `boolean` | `false` | Bindable. Shown and announced as mixed. |
| `disabled` | `boolean` | `false` | Natively disabled. |
| `label` or `children` | `string` or snippet | one required | The visible label, associated with the input. |
| `description` | `string` | none | Secondary text, the input's accessible description. |
| `name`, `value` | `string` | none | Form submission. |
| `onchange` | `(checked: boolean) => void` | none | Called once per change with the new value. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Checkbox bind:checked={notify} label={copy.notify} description={copy.frequency} />
<Checkbox
  bind:checked={allUnchecked}
  bind:indeterminate={allMixed}
  label={copy.mixedUnchecked}
  onchange={(value) => (changes = [...changes, `unchecked:${value}`])}
/>
```

The complete example is `project/apps/playground/src/primitives/CheckboxExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the checkbox. |
| Space | Toggles it; from mixed, checks it. |

## Accessibility

- Activating a mixed checkbox always checks it and clears mixed, whatever `checked` was before. The browser alone would uncheck one that was already checked.
- Each instance has its own label and description ids, stable between server and client rendering.

## Edge cases

- `checked` and `indeterminate` are independent: a parent "select all" sets `indeterminate` when some children are selected and clears it when all or none are.
- A form reset returns `checked` and `indeterminate`, and their bound values, to where they started.
