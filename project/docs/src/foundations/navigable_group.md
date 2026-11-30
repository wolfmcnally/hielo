# NavigableGroup

An application's own toolbar: a group of controls that is one tab stop, with arrow keys between them.

<!-- hielo:component NavigableGroup -->

<!-- hielo:graph begin one-hop NavigableGroup -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="NavigableGroup">
<div class="cg-viewport" aria-label="NavigableGroup: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 212" width="736" height="212" role="group" aria-label="NavigableGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-NavigableGroup-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="NavigableGroup" d="M417.6,70 L318.4,118" marker-end="url(#cg-arrow-one-hop-NavigableGroup-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="376" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="388" cy="39" r="4"/><text class="cg-name" x="461" y="57"><tspan x="461">ButtonGroup</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="NavigableGroup" data-users="ButtonGroup" data-uses="" role="img" aria-label="This component: NavigableGroup, public component, implemented"><rect class="cg-box" x="190" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="202" cy="129" r="4"/><text class="cg-name" x="275" y="147"><tspan x="275">NavigableGroup</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 252" width="272" height="252" role="group" aria-label="NavigableGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-NavigableGroup-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="NavigableGroup" d="M159.6,90 L112.4,138" marker-end="url(#cg-arrow-one-hop-NavigableGroup-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="144" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="156" cy="39" r="4"/><text class="cg-name" x="190" y="57"><tspan x="190">Button</tspan><tspan x="190" dy="20">Group</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="NavigableGroup" data-users="ButtonGroup" data-uses="" role="img" aria-label="This component: NavigableGroup, public component, implemented"><rect class="cg-box" x="36" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="48" cy="149" r="4"/><text class="cg-name" x="82" y="167"><tspan x="82">Navigable</tspan><tspan x="82" dy="20">Group</tspan></text></g></g></svg>
</div>
<figcaption>NavigableGroup, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ButtonGroup](button_group.md).
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/toolbars` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { NavigableGroup } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `ariaLabel` | `string` | required | The toolbar's accessible name. |
| `orientation` | `'horizontal' \| 'vertical' \| 'both'` | `'horizontal'` | Which arrow keys move between the controls; fixed when the group is created. |
| `getItemKey` | `(control: HTMLElement) => string \| number \| undefined` | | Returns a stable, unique key for a control that can be recreated. Returning `undefined` uses the control node as its identity. |
| `children` | snippet | required | The controls. |
| `class` | `string` | | A class on the toolbar. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<ButtonGroup ariaLabel={copy('resourceActions', 'Resource actions')} {items} onItemClick={run} />
<NavigableGroup ariaLabel={copy('formatting', 'Formatting')}>
  <Tooltip text={copy('wrapHelp', 'Wrap long lines')}>
    {#snippet children(trigger)}
      <ToggleButton {...trigger} bind:pressed={wrap}>{copy('wrap', 'Wrap')}</ToggleButton>
    {/snippet}
  </Tooltip>
  <Menu
    label={copy('insert', 'Insert')}
    items={[
      { id: 'table', text: copy('table', 'Table') },
      { id: 'image', text: copy('image', 'Image') },
    ]}
    onItemClick={run}
  />
```

The document-actions toolbar uses a caller-styled responsive grid. Focus stays put when the current row or column ends.

```svelte
<NavigableGroup
  ariaLabel={copy('actionGrid', 'Document actions')}
  orientation="both"
  class="action-grid-toolbar"
>
  <Button>{copy('actionOpen', 'Open')}</Button>
  <Button disabled>{copy('actionClose', 'Close')}</Button>
  <Button>{copy('actionSave', 'Save')}</Button>
  <Button disabled>{copy('actionDelete', 'Delete')}</Button>
  <Button disabled disabledReason={copy('actionShareReason', 'Sharing is locked')}>
    {copy('actionShare', 'Share')}
  </Button>
  <Button>{copy('actionPrint', 'Print')}</Button>
  <Button>{copy('actionExport', 'Export')}</Button>
</NavigableGroup>
```

The complete example is `project/apps/playground/src/primitives/ToolbarExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Into and out of the group, landing on the control focused last. |
| Right, Left Arrow (horizontal); Down, Up Arrow (vertical) | Next or previous control, wrapping at the ends. In a horizontal group laid out right to left, Left Arrow is next and Right Arrow previous. |
| Arrow keys (`both`) | Move to the nearest control in the pressed direction in the same rendered row or column. Focus stays at an edge. Left and Right follow the visual layout in either text direction. |
| Home, End | First or last control. |

## Accessibility

- The group is a `toolbar` named by `ariaLabel`. Single-axis toolbars declare their orientation.
- Its items are the enabled buttons and links inside it, other than those marked `hidden` or `inert`; a control hidden only by a style is still an item, so hide controls with the attribute or leave them out. A control marked `aria-disabled` stays an item, so its reason can be read; a natively disabled one is passed over, and disabling the current one moves the tab stop to another.
- Controls inside an overlay in the group, such as a [Menu](menu.md)'s items, are not its items. The group itself may sit inside a [Popover](popover.md).
- A control that uses the same arrow keys itself competes with the group for them: a radio group such as [SegmentedControl](segmented_control.md) in a horizontal toolbar, or a [Menu](menu.md) trigger (Down and Up Arrow open it) in a vertical one. Keep such controls out of a group when its active axis includes those arrows.

## Edge cases

- Dynamic controls keep one tab stop while any eligible control remains. Author reordered controls in a keyed `{#each}` block so their nodes keep their identity. For controls that can be recreated in the same update, use `getItemKey` to read a stable key such as an author-supplied `data-*` attribute.
- When the current control is removed, the tab stop goes to the closest surviving control in the previous order, with the next control winning a tie. If none survive, it goes to the first available control. Focus only follows this change if a control owned focus and its DOM move or removal caused focus to fall back to the page.
- A horizontal toolbar reads its computed `direction` on each horizontal arrow press. The playground's Citation toolbar sits in a right-to-left container, with a button that switches it. Home and End always go to the first and last control in document order.
- In two-axis mode, use `class` to apply a layout such as a CSS grid. Arrow keys use the rendered rows and columns as the layout reflows.
- [ButtonGroup](button_group.md) is a NavigableGroup of icon buttons with tooltips.
