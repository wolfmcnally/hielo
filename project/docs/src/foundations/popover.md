# Popover

A non-modal panel anchored to its trigger, for extra information or a few controls.

<!-- hielo:component Popover -->

<!-- hielo:graph begin one-hop Popover -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Popover">
<div class="cg-viewport" aria-label="Popover: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 466" width="736" height="466" role="group" aria-label="Popover: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Popover-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="387">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="DatePicker" data-to="Popover" d="M552.5,90 C500.8,160 463.3,210.3 440.1,240.8 L424,262" marker-end="url(#cg-arrow-one-hop-Popover-wide)"/><path class="cg-edge" data-from="DateRangePicker" data-to="Popover" d="M386.9,177 L396.8,262" marker-end="url(#cg-arrow-one-hop-Popover-wide)"/><path class="cg-edge" data-from="BreadcrumbGroup" data-to="Popover" d="M214.4,90 C267.3,160 310.4,210.3 343.6,240.8 L366.7,262" marker-end="url(#cg-arrow-one-hop-Popover-wide)"/><path class="cg-edge" data-from="Popover" data-to="Button" d="M368.9,324 L291.6,400" marker-end="url(#cg-arrow-one-hop-Popover-wide)"/><path class="cg-edge" data-from="Popover" data-to="Icon" d="M428,324 L495.5,400" marker-end="url(#cg-arrow-one-hop-Popover-wide)"/><path class="cg-edge" data-from="FilterChips" data-to="Popover" d="M568.9,214 L466.5,262" marker-end="url(#cg-arrow-one-hop-Popover-wide)"/><path class="cg-edge" data-from="FilterToken" data-to="Popover" d="M207.4,214 L324.7,262" marker-end="url(#cg-arrow-one-hop-Popover-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="BreadcrumbGroup" data-users="" data-uses="Button Link Popover" href="../navigation/breadcrumb_group.md" aria-label="BreadcrumbGroup, public component, implemented"><rect class="cg-box" x="106.2" y="28" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="118.2" cy="39" r="4"/><text class="cg-name" x="191.2" y="57"><tspan x="191.2">Breadcrumb</tspan><tspan x="191.2" dy="20">Group</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="DatePicker" data-users="" data-uses="Button CalendarGrid DateInput Popover" href="../forms/date_picker.md" aria-label="DatePicker, public component, implemented"><rect class="cg-box" x="490.4" y="28" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="502.4" cy="39" r="4"/><text class="cg-name" x="575.4" y="57"><tspan x="575.4">DatePicker</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="DateRangePicker" data-users="" data-uses="Button CalendarGrid DateInput FieldMessage FormField Popover RelativeRange SegmentedControl TimeInput" href="../forms/date_range_picker.md" aria-label="DateRangePicker, public component, implemented"><rect class="cg-box" x="298.3" y="115" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="310.3" cy="126" r="4"/><text class="cg-name" x="383.3" y="144"><tspan x="383.3">DateRangePicker</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="FilterChips" data-users="PropertyFilter" data-uses="Button FilterToken Icon Popover" href="../table/filter_chips.md" aria-label="FilterChips, public component, implemented"><rect class="cg-box" x="550" y="152" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="562" cy="163" r="4"/><text class="cg-name" x="635" y="181"><tspan x="635">FilterChips</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="FilterToken" data-users="FilterChips" data-uses="Button Popover" href="../architecture/internal_components.md#filtertoken" aria-label="FilterToken, internal component, implemented"><rect class="cg-box" x="46.6" y="152" width="170" height="62"/><rect class="cg-inner" x="49.6" y="155" width="164" height="56"/><circle class="cg-glyph" cx="58.6" cy="163" r="4"/><text class="cg-name" x="131.6" y="181"><tspan x="131.6">FilterToken</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Popover" data-users="BreadcrumbGroup DatePicker DateRangePicker FilterChips FilterToken" data-uses="Button Icon" role="img" aria-label="This component: Popover, public component, implemented"><rect class="cg-box" x="315.4" y="262" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="327.4" cy="273" r="4"/><text class="cg-name" x="400.4" y="291"><tspan x="400.4">Popover</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="175.1" y="400" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="187.1" cy="411" r="4"/><text class="cg-name" x="260.1" y="429"><tspan x="260.1">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="438.1" y="400" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="450.1" cy="411" r="4"/><text class="cg-name" x="523.1" y="429"><tspan x="523.1">Icon</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 742" width="272" height="742" role="group" aria-label="Popover: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Popover-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="604.2">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="DatePicker" data-to="Popover" d="M101,109.5 C135.9,145.9 154,164.5 155.1,165.5 C156.7,166.8 157.5,184.8 157.5,219.6 C157.5,254.4 156.6,272.7 154.8,274.5 C153,276.3 152.1,294.9 152.1,330.1 C152.1,358.9 156.1,401.9 164,459.2" marker-end="url(#cg-arrow-one-hop-Popover-narrow)"/><path class="cg-edge" data-from="DateRangePicker" data-to="Popover" d="M110.5,260.6 L159.8,459.2" marker-end="url(#cg-arrow-one-hop-Popover-narrow)"/><path class="cg-edge" data-from="BreadcrumbGroup" data-to="Popover" d="M196.5,152.4 C170.2,232.2 156.3,272.9 154.8,274.5 C153,276.3 152.1,294.9 152.1,330.1 C152.1,358.9 156.1,401.9 164,459.2" marker-end="url(#cg-arrow-one-hop-Popover-narrow)"/><path class="cg-edge" data-from="Popover" data-to="Button" d="M178.4,541.2 L201.6,655.6" marker-end="url(#cg-arrow-one-hop-Popover-narrow)"/><path class="cg-edge" data-from="Popover" data-to="Icon" d="M142,541.2 L90,617.2" marker-end="url(#cg-arrow-one-hop-Popover-narrow)"/><path class="cg-edge" data-from="FilterChips" data-to="Popover" d="M96.1,411.2 L135.9,459.2" marker-end="url(#cg-arrow-one-hop-Popover-narrow)"/><path class="cg-edge" data-from="FilterToken" data-to="Popover" d="M200.4,371.1 L179.6,459.2" marker-end="url(#cg-arrow-one-hop-Popover-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="BreadcrumbGroup" data-users="" data-uses="Button Link Popover" href="../navigation/breadcrumb_group.md" aria-label="BreadcrumbGroup, public component, implemented"><rect class="cg-box" x="164" y="70.4" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="81.4" r="4"/><text class="cg-name" x="210" y="99.4"><tspan x="210">Bread-</tspan><tspan x="210" dy="20">crumb</tspan><tspan x="210" dy="20">Group</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="DatePicker" data-users="" data-uses="Button CalendarGrid DateInput Popover" href="../forms/date_picker.md" aria-label="DatePicker, public component, implemented"><rect class="cg-box" x="16" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="39" r="4"/><text class="cg-name" x="62" y="57"><tspan x="62">Date</tspan><tspan x="62" dy="20">Picker</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="DateRangePicker" data-users="" data-uses="Button CalendarGrid DateInput FieldMessage FormField Popover RelativeRange SegmentedControl TimeInput" href="../forms/date_range_picker.md" aria-label="DateRangePicker, public component, implemented"><rect class="cg-box" x="54.3" y="178.6" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="66.3" cy="189.6" r="4"/><text class="cg-name" x="100.3" y="207.6"><tspan x="100.3">Date</tspan><tspan x="100.3" dy="20">Range</tspan><tspan x="100.3" dy="20">Picker</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="FilterChips" data-users="PropertyFilter" data-uses="Button FilterToken Icon Popover" href="../table/filter_chips.md" aria-label="FilterChips, public component, implemented"><rect class="cg-box" x="16" y="329.2" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="340.2" r="4"/><text class="cg-name" x="62" y="358.2"><tspan x="62">FilterChips</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="FilterToken" data-users="FilterChips" data-uses="Button Popover" href="../architecture/internal_components.md#filtertoken" aria-label="FilterToken, internal component, implemented"><rect class="cg-box" x="164" y="289.1" width="92" height="82"/><rect class="cg-inner" x="167" y="292.1" width="86" height="76"/><circle class="cg-glyph" cx="176" cy="300.1" r="4"/><text class="cg-name" x="210" y="318.1"><tspan x="210">Filter</tspan><tspan x="210" dy="20">Token</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Popover" data-users="BreadcrumbGroup DatePicker DateRangePicker FilterChips FilterToken" data-uses="Button Icon" role="img" aria-label="This component: Popover, public component, implemented"><rect class="cg-box" x="124" y="459.2" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="136" cy="470.2" r="4"/><text class="cg-name" x="170" y="488.2"><tspan x="170">Popover</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="164" y="655.6" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="666.6" r="4"/><text class="cg-name" x="210" y="684.6"><tspan x="210">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="16" y="617.2" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="628.2" r="4"/><text class="cg-name" x="62" y="646.2"><tspan x="62">Icon</tspan></text></a></g></svg>
</div>
<figcaption>Popover, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [BreadcrumbGroup](../navigation/breadcrumb_group.md), [DatePicker](../forms/date_picker.md), [DateRangePicker](../forms/date_range_picker.md), [FilterChips](../table/filter_chips.md), [FilterToken](../architecture/internal_components.md#filtertoken).
- Uses: [Button](button.md), [Icon](icon.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/popover` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Popover } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `triggerText` or `trigger` | `string` or snippet | one required | The trigger button's content. Long labels wrap to fit the available width. |
| `triggerAriaLabel` | `string` | the trigger text | Accessible name for an icon-only trigger or to distinguish otherwise identical triggers. |
| `header` | `string` | required | The panel's title, which names it. |
| `children` | snippet | required | The panel's content. |
| `open` | `boolean` | `false` | Bindable; follows every way the panel opens or closes. |
| `placement` | `'block-start'\|'block-end'\|'inline-start'\|'inline-end'` | below the trigger | Preferred side, relative to the reading direction. The panel can change sides to stay in view. |
| `maxWidth` | CSS width | `24rem` | Caps the panel width. The viewport may reduce it further. |
| `fixedWidth` | `boolean` | `false` | Fills the width set by `maxWidth`, subject to the available space. |
| `dismissButton` | `boolean` | `true` | Shows the built-in dismiss button. Escape and outside clicks still close the panel when it is hidden. |
| `dismissLabel` | `string` | `'Close'` | The dismiss button's accessible name. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Popover bind:open triggerText={copy.readingState} header={copy.readingState}>
  <p>{copy.thawBeforeUse}</p>
  <button type="button" class="plain" onclick={() => (open = false)}>{copy.gotIt}</button>
</Popover>
```

The long-label panel contains a copy action for the exported file. Its confirmation and manual fallback stay with the **Copy** button inside the panel.

```svelte
<Popover triggerText={copy.thawBeforeUse} header={copy.readingState} placement="block-end">
  <p>{copy.stateMayChange}</p>
  <CopyToClipboard text="north-ridge.csv" />
</Popover>
```

The complete example is `project/apps/playground/src/primitives/PopoverExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Enter, Space | On the trigger, opens or closes the panel. |
| Escape | Closes the panel and returns focus to the trigger. |

## Accessibility

- The panel is a non-modal `dialog` named by its header. Opening moves focus inside, to the first focusable element or to the panel itself if it contains no focusable elements.
- Escape and the dismiss button return focus to the trigger. A click elsewhere closes the panel and leaves focus where the click put it.
- The trigger reports `aria-expanded` and is the browser's invoker for the panel, so clicking it while open closes it.

## Edge cases

- Opening a menu or another popover closes this one, and `open` becomes false.
- If a preferred inline side is too narrow, the panel tries the opposite side and then the space above or below the trigger. In a small viewport the panel is limited to the space available and scrolls.
- Opened from the keyboard after the page was scrolled so that its trigger is out of view, the popover scrolls the trigger back into view first, so the panel opens in view.

## Clipping and stacking

The open panel uses the browser's top layer and stays in its original DOM subtree. An ancestor with `overflow: hidden` and a transform can clip an ordinary overlay, and a higher-stacked sibling can cover it. In the playground's long-label example, the trigger sits in just such an ancestor. The panel opens across the edge and above the shaded sibling; the controls inside it remain usable. [CSS top-layer rules](https://drafts.csswg.org/css-position-4/#top-styling)

This works without a mount target. An open panel still follows the viewport placement and size limits described above. To keep clipboard feedback with its control inside the panel, place the whole [CopyToClipboard](copy_to_clipboard.md) component in the panel content.
