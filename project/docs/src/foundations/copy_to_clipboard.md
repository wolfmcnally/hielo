# CopyToClipboard

Copies a value to the clipboard and confirms inline, with a manual fallback when the clipboard is unavailable.

<!-- hielo:component CopyToClipboard -->

<!-- hielo:graph begin one-hop CopyToClipboard -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="CopyToClipboard">
<div class="cg-viewport" aria-label="CopyToClipboard: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 352" width="736" height="352" role="group" aria-label="CopyToClipboard: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-CopyToClipboard-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="CopyToClipboard" data-to="Button" d="M204.9,160 L114.1,306" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-wide)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="Icon" d="M292.2,160 L560.8,236" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-wide)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="LiveRegion" d="M228.9,160 L268.2,236" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-wide)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="StatusIndicator" d="M255.8,160 C339,207.4 392.5,246 416.2,275.8 L440.2,306" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-wide)"/><path class="cg-edge" data-from="KeyValuePairs" data-to="CopyToClipboard" d="M360.6,70 L261.4,118" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="KeyValuePairs" data-users="" data-uses="CopyToClipboard" href="../navigation/key_value_pairs.md" aria-label="KeyValuePairs, public component, implemented"><rect class="cg-box" x="319" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="331" cy="39" r="4"/><text class="cg-name" x="404" y="57"><tspan x="404">KeyValuePairs</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="CopyToClipboard" data-users="KeyValuePairs" data-uses="Button Icon LiveRegion StatusIndicator" role="img" aria-label="This component: CopyToClipboard, public component, implemented"><rect class="cg-box" x="133" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="145" cy="129" r="4"/><text class="cg-name" x="218" y="147"><tspan x="218">CopyToClipboard</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="16" y="306" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="28" cy="317" r="4"/><text class="cg-name" x="101" y="335"><tspan x="101">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="550" y="236" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="562" cy="247" r="4"/><text class="cg-name" x="635" y="265"><tspan x="635">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" href="live_region.md" aria-label="LiveRegion, public component, implemented"><rect class="cg-box" x="194.1" y="236" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="206.1" cy="247" r="4"/><text class="cg-name" x="279.1" y="265"><tspan x="279.1">LiveRegion</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="StatusIndicator" data-users="Cards CopyToClipboard ErrorState LoadingState ProgressBar ResourceTable TreeBody" data-uses="Icon Spinner" href="status_indicator.md" aria-label="StatusIndicator, public component, implemented"><rect class="cg-box" x="371.9" y="306" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="383.9" cy="317" r="4"/><text class="cg-name" x="456.9" y="335"><tspan x="456.9">StatusIndicator</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 501" width="272" height="501" role="group" aria-label="CopyToClipboard: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-CopyToClipboard-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="CopyToClipboard" data-to="Button" d="M126.2,200 L185.7,276" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-narrow)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="Icon" d="M94.6,200 L69.3,307.4" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-narrow)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="LiveRegion" d="M110.1,200 C138.1,304 161.4,368.5 179.8,393.4 L187.1,403.3" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-narrow)"/><path class="cg-edge" data-from="CopyToClipboard" data-to="StatusIndicator" d="M106.9,200 C117.3,265.9 122.5,312 122.5,338.4 C122.5,362.7 109.5,394.8 83.6,434.7" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-narrow)"/><path class="cg-edge" data-from="KeyValuePairs" data-to="CopyToClipboard" d="M179.5,90 L132.3,138" marker-end="url(#cg-arrow-one-hop-CopyToClipboard-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="KeyValuePairs" data-users="" data-uses="CopyToClipboard" href="../navigation/key_value_pairs.md" aria-label="KeyValuePairs, public component, implemented"><rect class="cg-box" x="163.9" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="175.9" cy="39" r="4"/><text class="cg-name" x="209.9" y="57"><tspan x="209.9">KeyValue</tspan><tspan x="209.9" dy="20">Pairs</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="CopyToClipboard" data-users="KeyValuePairs" data-uses="Button Icon LiveRegion StatusIndicator" role="img" aria-label="This component: CopyToClipboard, public component, implemented"><rect class="cg-box" x="55.9" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="67.9" cy="149" r="4"/><text class="cg-name" x="101.9" y="167"><tspan x="101.9">CopyTo</tspan><tspan x="101.9" dy="20">Clipboard</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="164" y="276" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="287" r="4"/><text class="cg-name" x="210" y="305"><tspan x="210">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="16" y="307.4" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="318.4" r="4"/><text class="cg-name" x="62" y="336.4"><tspan x="62">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" href="live_region.md" aria-label="LiveRegion, public component, implemented"><rect class="cg-box" x="164" y="403.3" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="414.3" r="4"/><text class="cg-name" x="210" y="432.3"><tspan x="210">Live</tspan><tspan x="210" dy="20">Region</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="StatusIndicator" data-users="Cards CopyToClipboard ErrorState LoadingState ProgressBar ResourceTable TreeBody" data-uses="Icon Spinner" href="status_indicator.md" aria-label="StatusIndicator, public component, implemented"><rect class="cg-box" x="16" y="434.7" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="445.7" r="4"/><text class="cg-name" x="62" y="463.7"><tspan x="62">Status</tspan><tspan x="62" dy="20">Indicator</tspan></text></a></g></svg>
</div>
<figcaption>CopyToClipboard, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [KeyValuePairs](../navigation/key_value_pairs.md).
- Uses: [Button](button.md), [Icon](icon.md), [LiveRegion](live_region.md), [StatusIndicator](status_indicator.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/feedback` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { CopyToClipboard } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `text` | `string` | The value copied, read when the button is pressed. |
| `displayText` | `string` | Optional text shown beside the inline button. Defaults to `text`; the clipboard and fallback field still use `text`. |
| `variant` | `'button' \| 'inline'` | `'button'` (the default) shows a labelled button; `'inline'` shows the value followed by an icon button. |
| `copyLabel` | `string` | The button's text, or the icon button's name; the catalogue's `feedback.copy` by default. |
| `copiedText` | `string` | The confirmation; `feedback.copied` by default. |
| `failedText` | `string` | The fallback's instruction; `feedback.copyFailed` by default. |
| `onCopyResult` | `(result: { status: 'copied'; text: string } \| { status: 'failed' }) => void` | Optional callback when the automatic clipboard write settles while the component is still mounted. |
| `disabled` | `boolean` | Prevents copying in either variant. Defaults to `false`. |
| `disabledReason` | `string` | Explains why copying is unavailable. With a reason, a disabled button stays focusable. |
| `class` | `string` | A class added to the wrapper. |

The callback runs once per automatic write. A successful result carries the exact `text` captured when the button was pressed. A failed result carries only `status` and covers an unavailable clipboard or a write that throws or rejects. If the user copies manually from the fallback field, that action does not call `onCopyResult`.

Both variants show their usual inline status and announce the result whether or not you pass a callback. On failure, the callback runs before the fallback evaluates focus. If the user or your callback has moved focus to another control, the fallback leaves it there.

## Example

At narrow widths, inline previews can wrap within an uninterrupted value such as a checksum. Copying still writes the original `text` in full. The feedback example shows a checksum in a narrow container.

Excerpts of the playground example, checked against it by the test suite:

```svelte
<CopyToClipboard
  text={copyValue}
  copyLabel={copy('copyReadingId', 'Copy reading ID')}
  onCopyResult={handleCopyResult}
/>
```

```svelte
<CopyToClipboard
  variant="inline"
  text="wx:station:1234"
  displayText={copy('station', 'Station 1234')}
  copyLabel={copy('copyStationId', 'Copy station ID')}
/>
```

The complete example is `project/apps/playground/src/primitives/FeedbackExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Enter or Space | On the button, copies the value. |
| Ctrl+C or ⌘C | In the fallback field, copies the selected text. |

## Accessibility

- A successful copy shows a success status beside the button and is announced politely.
- When the clipboard is missing, refuses, or fails, a read-only field named **Text to copy** shows exactly the value that was attempted, line breaks included, described by the instruction, and the failure is announced. If focus is still on the button, the field takes focus with its whole text selected; if the user has moved on, focus stays where they are and the field waits beside the button.
- A disabled button with a reason exposes it as an accessible description and shows it on focus or hover. Without a reason, the button is natively disabled.
- While a copy is pending, the button is busy and cannot start another one.

## Clipping and stacking

Keep the confirmation and manual-copy field with the copy button. Give them room to expand in the surrounding layout. If a fixed-height container with `overflow: hidden` would clip them, put the whole clipboard control inside [Popover](popover.md#example) and choose the panel's preferred side with `placement`. Open the panel, Tab to **Copy**, and press Enter or Space. A successful copy leaves focus where it is. If the write fails while **Copy** still has focus, the fallback field receives focus with the attempted text selected. Escape closes the panel and returns focus to its opener.

The panel opens on request and may choose another side or scroll to fit the viewport. This places the whole copy control in the panel. If **Copy** needs to stay visible in the page, give its inline feedback room to expand there. You can use `onCopyResult` to update other application UI while keeping the local confirmation and manual fallback available.
