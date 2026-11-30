# ToggleButton

A button that stays pressed or not, such as a formatting switch in a toolbar.

<!-- hielo:component ToggleButton -->

<!-- hielo:graph begin one-hop ToggleButton -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ToggleButton">
<div class="cg-viewport" aria-label="ToggleButton: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 282" width="736" height="282" role="group" aria-label="ToggleButton: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ToggleButton-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="ToggleButton" d="M384.6,70 L285.4,118" marker-end="url(#cg-arrow-one-hop-ToggleButton-wide)"/><path class="cg-edge" data-from="ToggleButton" data-to="Button" d="M253.1,160 L293.5,236" marker-end="url(#cg-arrow-one-hop-ToggleButton-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="343" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="355" cy="39" r="4"/><text class="cg-name" x="428" y="57"><tspan x="428">ButtonGroup</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="ToggleButton" data-users="ButtonGroup" data-uses="Button" role="img" aria-label="This component: ToggleButton, public component, implemented"><rect class="cg-box" x="157" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="169" cy="129" r="4"/><text class="cg-name" x="242" y="147"><tspan x="242">ToggleButton</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="219.6" y="236" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="231.6" cy="247" r="4"/><text class="cg-name" x="304.6" y="265"><tspan x="304.6">Button</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 342" width="272" height="342" role="group" aria-label="ToggleButton: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ToggleButton-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="ToggleButton" d="M132.4,90 L179.6,138" marker-end="url(#cg-arrow-one-hop-ToggleButton-narrow)"/><path class="cg-edge" data-from="ToggleButton" data-to="Button" d="M197.2,200 L165.6,276" marker-end="url(#cg-arrow-one-hop-ToggleButton-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="56" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="68" cy="39" r="4"/><text class="cg-name" x="102" y="57"><tspan x="102">Button</tspan><tspan x="102" dy="20">Group</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="ToggleButton" data-users="ButtonGroup" data-uses="Button" role="img" aria-label="This component: ToggleButton, public component, implemented"><rect class="cg-box" x="164" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="149" r="4"/><text class="cg-name" x="210" y="167"><tspan x="210">Toggle</tspan><tspan x="210" dy="20">Button</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="106.8" y="276" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="118.8" cy="287" r="4"/><text class="cg-name" x="152.8" y="305"><tspan x="152.8">Button</tspan></text></a></g></svg>
</div>
<figcaption>ToggleButton, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ButtonGroup](button_group.md).
- Uses: [Button](button.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/toolbars` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ToggleButton } from '@wolfmcnally/hielo';
```

## Props

Every [Button](button.md) prop, including its variants, `element` binding and unavailable states, plus:

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `pressed` | `boolean` | `false` | Bindable; flips on each activation. |
| `pressedIcon` | snippet | `icon` | Decorative icon shown while pressed. Keep the accessible name the same for both states. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<ToggleButton {...trigger} bind:pressed={wrap}>{copy('wrap', 'Wrap')}</ToggleButton>
```

The complete example is `project/apps/playground/src/primitives/ToolbarExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Enter, Space | Flips the pressed state. |

## Accessibility

- The button reports its state with `aria-pressed`; its name stays the same whether pressed or not.
- While disabled, loading or marked `aria-disabled`, activating it does not flip it, and a submit toggle does not submit its form.

## Edge cases

- A pressed button reads like a primary one; while unavailable it shows the unavailable style whatever its state.
