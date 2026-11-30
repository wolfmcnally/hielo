# Alert

A message about part of the page at a severity, with an optional action and dismiss button.

<!-- hielo:component Alert -->

<!-- hielo:graph begin one-hop Alert -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Alert">
<div class="cg-viewport" aria-label="Alert: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 294" width="736" height="294" role="group" aria-label="Alert: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Alert-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Alert" data-to="Button" d="M233.1,160 L129.6,236" marker-end="url(#cg-arrow-one-hop-Alert-wide)"/><path class="cg-edge" data-from="Alert" data-to="Icon" d="M326.1,160 L558.9,236" marker-end="url(#cg-arrow-one-hop-Alert-wide)"/><path class="cg-edge" data-from="Alert" data-to="Spinner" d="M277.9,160 L345.9,247.9" marker-end="url(#cg-arrow-one-hop-Alert-wide)"/><path class="cg-edge" data-from="Flashbar" data-to="Alert" d="M404.3,70 L305.1,118" marker-end="url(#cg-arrow-one-hop-Alert-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Flashbar" data-users="" data-uses="Alert Button LiveRegion" href="flashbar.md" aria-label="Flashbar, public component, implemented"><rect class="cg-box" x="362.7" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="374.7" cy="39" r="4"/><text class="cg-name" x="447.7" y="57"><tspan x="447.7">Flashbar</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Alert" data-users="Flashbar" data-uses="Button Icon Spinner" role="img" aria-label="This component: Alert, public component, implemented"><rect class="cg-box" x="176.7" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="188.7" cy="129" r="4"/><text class="cg-name" x="261.7" y="147"><tspan x="261.7">Alert</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="16" y="236" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="28" cy="247" r="4"/><text class="cg-name" x="101" y="265"><tspan x="101">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="538.3" y="236" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="550.3" cy="247" r="4"/><text class="cg-name" x="623.3" y="265"><tspan x="623.3">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Spinner" data-users="Alert Button ChoiceStatus EditableCell StatusIndicator TreeBody" data-uses="" href="spinner.md" aria-label="Spinner, public component, implemented"><rect class="cg-box" x="277.1" y="247.9" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="289.1" cy="258.9" r="4"/><text class="cg-name" x="362.1" y="276.9"><tspan x="362.1">Spinner</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 368" width="272" height="368" role="group" aria-label="Alert: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Alert-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Alert" data-to="Button" d="M118.6,160 L190.2,236" marker-end="url(#cg-arrow-one-hop-Alert-narrow)"/><path class="cg-edge" data-from="Alert" data-to="Icon" d="M92.3,160 L68.5,236" marker-end="url(#cg-arrow-one-hop-Alert-narrow)"/><path class="cg-edge" data-from="Alert" data-to="Spinner" d="M104.9,160 C118.1,207.3 126.4,248.3 129.7,283.1 L133.5,321.9" marker-end="url(#cg-arrow-one-hop-Alert-narrow)"/><path class="cg-edge" data-from="Flashbar" data-to="Alert" d="M181.6,70 L124,118" marker-end="url(#cg-arrow-one-hop-Alert-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Flashbar" data-users="" data-uses="Alert Button LiveRegion" href="flashbar.md" aria-label="Flashbar, public component, implemented"><rect class="cg-box" x="160.8" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="172.8" cy="39" r="4"/><text class="cg-name" x="206.8" y="57"><tspan x="206.8">Flashbar</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Alert" data-users="Flashbar" data-uses="Button Icon Spinner" role="img" aria-label="This component: Alert, public component, implemented"><rect class="cg-box" x="52.8" y="118" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="64.8" cy="129" r="4"/><text class="cg-name" x="98.8" y="147"><tspan x="98.8">Alert</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="164" y="236" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="176" cy="247" r="4"/><text class="cg-name" x="210" y="265"><tspan x="210">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="16" y="236" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="28" cy="247" r="4"/><text class="cg-name" x="62" y="265"><tspan x="62">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Spinner" data-users="Alert Button ChoiceStatus EditableCell StatusIndicator TreeBody" data-uses="" href="spinner.md" aria-label="Spinner, public component, implemented"><rect class="cg-box" x="89.5" y="321.9" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="101.5" cy="332.9" r="4"/><text class="cg-name" x="135.5" y="350.9"><tspan x="135.5">Spinner</tspan></text></a></g></svg>
</div>
<figcaption>Alert, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [Flashbar](flashbar.md).
- Uses: [Button](button.md), [Icon](icon.md), [Spinner](spinner.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/feedback` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Alert, type FeedbackType } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `type` | `FeedbackType`: `'success' \| 'error' \| 'warning' \| 'info' \| 'in-progress'` | The severity; `'info'` by default. |
| `iconAriaLabel` | `string` | Accessible name for the severity icon. An omitted or blank label uses the localized severity. |
| `header` | `string` | A bold first line. |
| `children` | snippet | The message. |
| `action` | snippet | Controls beside the message, such as a button. |
| `onDismiss` | `() => void` | Shows a dismiss button and runs when it is activated while enabled. Omit it for a non-dismissible alert. |
| `dismissDisabled` | `boolean` | Keeps the dismiss button visible and focusable while blocking activation. Defaults to `false`. |
| `class` | `string` | A class added to the alert. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Alert type="warning" header={copy('frostAlerts', 'Frost alerts are off')}>
  {copy('frostWarnings', 'Frost warnings will not be sent.')}
  {#snippet action()}<Button>{copy('turnOn', 'Turn on')}</Button>{/snippet}
</Alert>
```

Render the alert inside a Svelte `{#if}` block to control visibility. The same state can control visibility from outside the alert and from its `onDismiss` callback. In this example, the owner can hide the alert at any time. A sync in progress disables the dismiss button.

```svelte
{#if showSyncNotice}
  <div bind:this={syncNotice}>
    <Alert
      type={syncInProgress ? 'in-progress' : 'info'}
      onDismiss={dismissSyncNotice}
      dismissDisabled={syncInProgress}
    >
      {copy('syncNotice', 'Radar readings sync')}
    </Alert>
  </div>
{/if}
```

The complete example is `project/apps/playground/src/primitives/FeedbackExample.svelte`.

## Keyboard

Tab reaches the action and the dismiss button. The dismiss button stays in the tab order while disabled. The alert itself is outside the tab order.

## Accessibility

- The icon uses the localized severity by default. Supply `iconAriaLabel` for a more specific description of that severity.
- An alert has no live semantics. When one appears after the page has loaded, announce it through an [announcer](live_region.md), or use a [Flashbar](flashbar.md).
- The caller owns rendering and focus. When hiding the alert would remove the focused control, move focus to a sensible surviving element, such as the visibility control in the example.
