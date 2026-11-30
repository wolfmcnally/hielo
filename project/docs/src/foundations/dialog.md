# Dialog

A modal dialog on the native `<dialog>` element. While it is open, the rest of the page is inert and does not scroll.

<!-- hielo:component Dialog -->

<!-- hielo:graph begin one-hop Dialog -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Dialog">
<div class="cg-viewport" aria-label="Dialog: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 314" width="736" height="314" role="group" aria-label="Dialog: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Dialog-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="254.8">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Dialog" data-to="Button" d="M359.4,191.8 L274.7,267.8" marker-end="url(#cg-arrow-one-hop-Dialog-wide)"/><path class="cg-edge" data-from="Dialog" data-to="Icon" d="M406.2,191.8 L490.9,267.8" marker-end="url(#cg-arrow-one-hop-Dialog-wide)"/><path class="cg-edge" data-from="ResourceTable" data-to="Dialog" d="M573.9,101.8 L440.9,149.8" marker-end="url(#cg-arrow-one-hop-Dialog-wide)"/><path class="cg-edge" data-from="TablePreferences" data-to="Dialog" d="M191.8,101.8 L324.7,149.8" marker-end="url(#cg-arrow-one-hop-Dialog-wide)"/><path class="cg-edge" data-from="MoveDialog" data-to="Dialog" d="M382.9,70 L382.8,149.8" marker-end="url(#cg-arrow-one-hop-Dialog-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="MoveDialog" data-users="ResourceTable ResourceTree" data-uses="Button Dialog TreeBody" href="../tree/move_dialog.md" aria-label="MoveDialog, public component, implemented"><rect class="cg-box" x="297.9" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="309.9" cy="39" r="4"/><text class="cg-name" x="382.9" y="57"><tspan x="382.9">MoveDialog</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="../table/overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="547" y="59.8" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="559" cy="70.8" r="4"/><text class="cg-name" x="632" y="88.8"><tspan x="632">ResourceTable</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="TablePreferences" data-users="Cards ResourceTable" data-uses="Button Checkbox Dialog Icon LiveRegion" href="../table/table_preferences.md" aria-label="TablePreferences, public component, implemented"><rect class="cg-box" x="48.7" y="59.8" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="60.7" cy="70.8" r="4"/><text class="cg-name" x="133.7" y="88.8"><tspan x="133.7">TablePreferences</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Dialog" data-users="MoveDialog ResourceTable TablePreferences" data-uses="Button Icon" role="img" aria-label="This component: Dialog, public component, implemented"><rect class="cg-box" x="297.8" y="149.8" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="309.8" cy="160.8" r="4"/><text class="cg-name" x="382.8" y="178.8"><tspan x="382.8">Dialog</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="166.3" y="267.8" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="178.3" cy="278.8" r="4"/><text class="cg-name" x="251.3" y="296.8"><tspan x="251.3">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="429.3" y="267.8" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="441.3" cy="278.8" r="4"/><text class="cg-name" x="514.3" y="296.8"><tspan x="514.3">Icon</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 591" width="272" height="591" role="group" aria-label="Dialog: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Dialog-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="453.1">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Dialog" data-to="Button" d="M178.3,390.1 L201.7,504.6" marker-end="url(#cg-arrow-one-hop-Dialog-narrow)"/><path class="cg-edge" data-from="Dialog" data-to="Icon" d="M142,390.1 L90,466.1" marker-end="url(#cg-arrow-one-hop-Dialog-narrow)"/><path class="cg-edge" data-from="ResourceTable" data-to="Dialog" d="M96.1,260.1 L135.9,308.1" marker-end="url(#cg-arrow-one-hop-Dialog-narrow)"/><path class="cg-edge" data-from="TablePreferences" data-to="Dialog" d="M200.4,220 L179.6,308.1" marker-end="url(#cg-arrow-one-hop-Dialog-narrow)"/><path class="cg-edge" data-from="MoveDialog" data-to="Dialog" d="M112,110 L160,308.1" marker-end="url(#cg-arrow-one-hop-Dialog-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="MoveDialog" data-users="ResourceTable ResourceTree" data-uses="Button Dialog TreeBody" href="../tree/move_dialog.md" aria-label="MoveDialog, public component, implemented"><rect class="cg-box" x="56" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="68" cy="39" r="4"/><text class="cg-name" x="102" y="57"><tspan x="102">Move</tspan><tspan x="102" dy="20">Dialog</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="../table/overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="16" y="178.1" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="189.1" r="4"/><text class="cg-name" x="62" y="207.1"><tspan x="62">Resource</tspan><tspan x="62" dy="20">Table</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="TablePreferences" data-users="Cards ResourceTable" data-uses="Button Checkbox Dialog Icon LiveRegion" href="../table/table_preferences.md" aria-label="TablePreferences, public component, implemented"><rect class="cg-box" x="164" y="138" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="149" r="4"/><text class="cg-name" x="210" y="167"><tspan x="210">Table</tspan><tspan x="210" dy="20">Prefer-</tspan><tspan x="210" dy="20">ences</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Dialog" data-users="MoveDialog ResourceTable TablePreferences" data-uses="Button Icon" role="img" aria-label="This component: Dialog, public component, implemented"><rect class="cg-box" x="124" y="308.1" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="136" cy="319.1" r="4"/><text class="cg-name" x="170" y="337.1"><tspan x="170">Dialog</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="164" y="504.6" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="515.6" r="4"/><text class="cg-name" x="210" y="533.6"><tspan x="210">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="16" y="466.1" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="477.1" r="4"/><text class="cg-name" x="62" y="495.1"><tspan x="62">Icon</tspan></text></a></g></svg>
</div>
<figcaption>Dialog, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [MoveDialog](../tree/move_dialog.md), [ResourceTable](../table/overview.md), [TablePreferences](../table/table_preferences.md).
- Uses: [Button](button.md), [Icon](icon.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/dialog` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Dialog, type DismissReason, type DismissRequest } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `open` | `boolean` | `false` | Bindable. Setting it opens or closes the dialog. |
| `header` | `string` or snippet | required | The title, which names the dialog. |
| `children`, `footer` | snippets | | Body and footer. |
| `size` | `'small' \| 'medium' \| 'large' \| 'x-large' \| 'xx-large' \| 'max'` | `'medium'` | Width preset. `max` fills the available viewport width. |
| `width` | `string` | by preset | CSS width of the dialog, capped at the available viewport width. |
| `height` | `string` | content height | CSS height of the dialog, capped at the available viewport height. |
| `placement` | `'center' \| 'top' \| 'bottom'` | `'center'` | Vertical placement within the viewport gutters. |
| `contentInset` | `'default' \| 'none'` | `'default'` | Use `none` when body content supplies its own spacing. The header and footer keep their padding. |
| `closeLabel` | `string` | localized `'Close'` | The default close button's accessible name and the label passed to the authored close button. |
| `closeButton` | `false` or snippet | default icon button | Pass `false` to omit the header close button, or render your own control using the snippet's `{ dismiss, label, disabled, disabledReason }` argument. |
| `dismissDisabledReason` | `string` | none | While set, Escape, the close button and the backdrop all leave the dialog open, and the close button is disabled with this reason. Refused attempts report nothing. An empty string counts as unset. |
| `onDismissRequest` | `(request: DismissRequest) => void` | none | Asked before an enabled user route closes the dialog, with `request.reason`. Calling `request.preventDefault()` keeps it open, for example to ask for confirmation first and then close by setting `open` to false. Return values are ignored. |
| `onDismiss` | `(reason: DismissReason) => void` | none | Called once when a user route closed the dialog: `'escape'`, `'close-button'` or `'backdrop'`. By then `open` is already false; focus returns afterwards. |
| `returnFocus` | `HTMLElement \| (() => HTMLElement \| undefined)` | none | Receives focus on close when the element that opened the dialog is gone. A function is asked at that moment, for a target that changed while the dialog was open, such as a table's `focusTarget()`. |

## Example

Excerpts of the playground example, checked against it by the test suite. The complete example is `project/apps/playground/src/primitives/DialogExample.svelte`.

```svelte
<Dialog bind:open={renameOpen} header={copy.renameFolder} onDismiss={record}>
  <LiveRegion announcer={dialogAnnouncer} />
  <label class="hielo-space-between hielo-space-between--size-3">
    {copy.name}
    <!-- svelte-ignore a11y_autofocus -->
    <input bind:value={name} autofocus />
  </label>
  <label class="hielo-space-between hielo-space-between--size-3">
    {copy.similarNames}
    <input type="search" />
  </label>
  <p>
    <Button onclick={() => dialogAnnouncer.announce(copy.available.replace('{name}', () => name))}>
      {copy.checkName}
    </Button>
  </p>
  <form method="dialog"><button type="submit" class="plain">{copy.closeWithForm}</button></form>
  {#snippet footer()}
    <Button onclick={() => (renameOpen = false)}>{copy.cancel}</Button>
    <Button variant="primary" onclick={() => (renameOpen = false)}>{copy.save}</Button>
  {/snippet}
</Dialog>
```

A top-aligned dialog that refuses dismissal while its export runs, and asks before closing when a note would be lost. The authored close button uses the provided label and disabled state. Calling `dismiss` takes the `'close-button'` route through the same request and refusal checks.

```svelte
<Dialog
  bind:open={exportOpen}
  header={copy.exportReport}
  size="max"
  height="26rem"
  placement="top"
  dismissDisabledReason={exporting ? copy.exportInProgress : undefined}
  onDismissRequest={askBeforeClosing}
  onDismiss={record}
>
  {#snippet closeButton({ dismiss, label, disabled, disabledReason })}
    <Button {disabled} {disabledReason} onclick={dismiss}>{label}</Button>
  {/snippet}
```

```ts
function askBeforeClosing(request: DismissRequest) {
  requests = [...requests, request.reason];
  if (note) {
    request.preventDefault();
    discardOpen = true;
  }
}
```

The nested confirmation omits the header close button, so the footer actions are its visible controls. Escape still closes the confirmation first. It sits at the bottom, overrides the width of the `small` preset, and gives its body content control of the inset.

```svelte
  <Dialog
    bind:open={discardOpen}
    header={copy.discardQuestion}
    size="small"
    width="28rem"
    placement="bottom"
    contentInset="none"
    closeButton={false}
  >
```

If the content exceeds the available height, scroll inside the dialog to reach the rest of the body or footer.

## Keyboard

| Key | Action |
|---|---|
| Tab, Shift+Tab | Move through the dialog's controls; never to the page behind. |
| Escape | Dismisses the dialog, unless dismissal is disabled or the caller prevents it. When an open Popover or Menu inside the dialog handles Escape, that Escape closes only the inner layer; the next Escape reaches the dialog. |

## Accessibility

- Opening focuses the element marked `autofocus`, or else the first focusable element. The default header close button is first when rendered.
- Closing returns focus to the element that had it before opening; if that element was removed (for example, the dialog deleted the row it came from), to `returnFocus`. Give a fallback heading `tabindex="-1"` so it can take focus.
- A click on the backdrop dismisses; a click on blank space inside the dialog does not.
- Closing by setting `open` to false (a Save button, a `method="dialog"` form) reports no dismissal. Setting `open` to false is never refused or asked about, even while `dismissDisabledReason` is set.
- The native `requestClose()` takes the Escape route: it is refused, asked about and reported as `'escape'`. Setting `open` to false does none of these.
- While dismissal is disabled, the default close button stays in the tab order with `aria-disabled` and is described by the reason, which it also shows as a tooltip. Pass the snippet's `disabled` and `disabledReason` to a Hielo Button for the same behavior. Give an authored control an accessible name.
- A dialog with `dismissDisabledReason` or `onDismissRequest` handles Escape itself (with `closedby="none"`), so holding or repeating Escape never closes it behind the caller's back. It leaves Escape to text composition, to a dialog nested in it, to a control that handles Escape itself, to an open popover inside it, and to a search field that still has text. Focus on the page rather than in the dialog reaches no route. Without either prop, Escape is the browser's own close request, as for any modal dialog.
- Escape is shared with the dialog's contents: a control that handles Escape itself keeps it, whereas one that does not (a tooltip that only hides, for example) lets it reach the dialog too.
- Render a confirmation inside the dialog it confirms. Then, when both close together, focus returns to the dialog's opener.
- The page's live region is inert while a modal is open. To announce something while the dialog is open, render a [LiveRegion](live_region.md) inside it, as the example does.

## Edge cases

- Content stays rendered while the dialog is closed, so form values survive closing and reopening.
- Server-rendered markup never shows the dialog open, even when `open` starts true; it opens once mounted.
