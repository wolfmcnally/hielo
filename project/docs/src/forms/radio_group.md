# RadioGroup

<!-- hielo:component RadioGroup -->

<!-- hielo:graph begin one-hop RadioGroup -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="RadioGroup">
<div class="cg-viewport" aria-label="RadioGroup: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="RadioGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-RadioGroup-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="RelativeRange" data-to="RadioGroup" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-RadioGroup-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-internal cg-implemented" data-name="RelativeRange" data-users="DateRangePicker" data-uses="FormField RadioGroup" href="../architecture/internal_components.md#relativerange" aria-label="RelativeRange, internal component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42"/><rect class="cg-inner" x="379" y="31" width="164" height="36"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">RelativeRange</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="RadioGroup" data-users="RelativeRange" data-uses="" role="img" aria-label="This component: RadioGroup, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">RadioGroup</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 252" width="272" height="252" role="group" aria-label="RadioGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-RadioGroup-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="RelativeRange" data-to="RadioGroup" d="M159.6,90 L112.4,138" marker-end="url(#cg-arrow-one-hop-RadioGroup-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-internal cg-implemented" data-name="RelativeRange" data-users="DateRangePicker" data-uses="FormField RadioGroup" href="../architecture/internal_components.md#relativerange" aria-label="RelativeRange, internal component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="62"/><rect class="cg-inner" x="147" y="31" width="86" height="56"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Relative</tspan><tspan x="190" dy="20">Range</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="RadioGroup" data-users="RelativeRange" data-uses="" role="img" aria-label="This component: RadioGroup, public component, implemented"><rect class="cg-box" x="36" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="48" cy="149" r="4"/><text class="cg-name" x="82" y="167"><tspan x="82">Radio</tspan><tspan x="82" dy="20">Group</tspan></text></g></g></svg>
</div>
<figcaption>RadioGroup, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [RelativeRange](../architecture/internal_components.md#relativerange).
- Uses: none.
<!-- hielo:graph end -->

Native radios that share a name, so the browser moves between them with the arrow keys and submits the chosen value. The group is named by the field's caption and described by the field; each option can have its own description. A group with no visible caption is named by `ariaLabel` instead, outside any field.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `options` | `RadioOption[]` | required | Each `{ value, label, description?, disabled? }`. |
| `value` | `string` | none | Bindable: the chosen option's value; none is chosen when it matches no option. |
| `name` | `string` | generated | The radios' form name. |
| `id` | `string` | none | Native root ID for a standalone group. A captioned group uses its FormField's control ID. |
| `required`, `disabled` | `boolean` | `false` | On every radio. |
| `readonly` | `boolean` | `false` | Shows the choice without letting the user change it. The chosen radio, unless its option is disabled, stays focusable and is submitted. |
| `ariaControls` | `string` | none | The ids, space separated, of the elements whose content the choice controls. |
| `ariaLabel` | `string` | none | A nonblank name for a standalone group, one with no visible caption, outside any `FormField`. Inside a field the caption names the group, and an `ariaLabel` there refuses to render. |
| `direction` | `vertical` or `horizontal` | `vertical` | Stack radios or lay them out in a row that wraps as needed. |
| `onchange` | `(value: string) => void` | none | Called once per change. |

The direction affects layout only. The browser still moves between radios and submits their value in the usual way.

A read-only group keeps its chosen radio enabled, unless that option is disabled, and makes every other radio unavailable, so neither a pointer, the arrow keys nor a page without scripts can change the choice. Tab still reaches the chosen radio, and the form submits its value. The group exposes `aria-readonly`, but assistive technologies differ in whether they announce it when the chosen radio takes focus, so say why the choice is fixed in the field's description. Like a native read-only control, a read-only group is not required: it drops `required` from its radios and the group.

## Naming, required state and id

By default the group sits in a `FormField` with `group`: the visible caption names it through `aria-labelledby`, and the field's description, constraint and message describe it. A compact choice with no visible caption, such as a sort order beside a list, is a standalone group: it goes outside any field and is named by `ariaLabel`, which must not be blank. A standalone group has no description and is never marked invalid, since there is no field to show a message. The name is checked whenever it changes: a standalone group whose `ariaLabel` becomes blank or is removed, or a group in a field that is given one, refuses to render, naming the problem, rather than be unnamed or have the caption silently replace the given name.

`required` marks the group `aria-required` and each radio natively required, so the browser also blocks submitting the form while nothing is chosen. A form that validates in script sets `novalidate`, which turns off only the browser's check on submit: the group stays `aria-required`, and an explicit `checkValidity()` still reports the missing choice. Whether and how the required state is spoken depends on the assistive technology.

A group in a field takes its root ID from [FormField](form_field_component.md). Set the field's `controlId` to use the group as a fragment or ID reference target. An omitted or empty `controlId` uses the generated field ID. For a standalone group, set `id` to make the group itself a target. An omitted or empty `id` leaves the standalone root without an ID. Supply a document-unique ID without spaces and keep any references in sync if it changes. The standalone group still needs its own `ariaLabel`.

```svelte
<RadioGroup
  id="sort-order"
  ariaLabel={copy('sort', 'Sort order')}
  name="sort"
  options={sortOrders}
  direction="horizontal"
  required
/>
<Button type="reset" aria-controls="sort-order">{copy('clearSort', 'Clear sort order')}</Button>
```

The complete example is `project/apps/playground/src/primitives/FormExample.svelte`.

`ariaControls` belongs on a group whose choice changes other content, such as a detail paragraph that follows the chosen option; it sets `aria-controls` on the group.

See [RadioGroup, Toggle and ControlGroup](choice_controls.md) for the shared examples and guidance.
