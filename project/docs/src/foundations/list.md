# List

A native list, `ul` or `ol`, with the space between its items set by a spacing step. The items are either the application's own `li` elements, or one `li` per item of the application's data, laid out as an icon, content with actions at its end, and secondary content beneath.

<!-- hielo:component List -->

<!-- hielo:graph begin one-hop List -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="List">
<div class="cg-viewport" aria-label="List: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 193" width="736" height="193" role="group" aria-label="List: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-List-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="List" data-to="Button" d="M318.6,70 L149.1,146" marker-end="url(#cg-arrow-one-hop-List-wide)"/><path class="cg-edge" data-from="List" data-to="Icon" d="M412.3,70 L581.5,146" marker-end="url(#cg-arrow-one-hop-List-wide)"/><path class="cg-edge" data-from="List" data-to="LiveRegion" d="M365.5,70 L365.3,147" marker-end="url(#cg-arrow-one-hop-List-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="List" data-users="" data-uses="Button Icon LiveRegion" role="img" aria-label="This component: List, public component, implemented"><rect class="cg-box" x="280.5" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="292.5" cy="39" r="4"/><text class="cg-name" x="365.5" y="57"><tspan x="365.5">List</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="17.2" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="29.2" cy="157" r="4"/><text class="cg-name" x="102.2" y="175"><tspan x="102.2">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="543.3" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="555.3" cy="157" r="4"/><text class="cg-name" x="628.3" y="175"><tspan x="628.3">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" href="live_region.md" aria-label="LiveRegion, public component, implemented"><rect class="cg-box" x="280.3" y="147" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="292.3" cy="158" r="4"/><text class="cg-name" x="365.3" y="176"><tspan x="365.3">LiveRegion</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 343" width="272" height="343" role="group" aria-label="List: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-List-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="List" data-to="Button" d="M152.5,90 L193.4,166" marker-end="url(#cg-arrow-one-hop-List-narrow)"/><path class="cg-edge" data-from="List" data-to="Icon" d="M119.3,90 L78.6,166" marker-end="url(#cg-arrow-one-hop-List-narrow)"/><path class="cg-edge" data-from="List" data-to="LiveRegion" d="M135.9,90 L135.5,276.5" marker-end="url(#cg-arrow-one-hop-List-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="List" data-users="" data-uses="Button Icon LiveRegion" role="img" aria-label="This component: List, public component, implemented"><rect class="cg-box" x="89.9" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="101.9" cy="39" r="4"/><text class="cg-name" x="135.9" y="57"><tspan x="135.9">List</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="164" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="177" r="4"/><text class="cg-name" x="210" y="195"><tspan x="210">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="16" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="177" r="4"/><text class="cg-name" x="62" y="195"><tspan x="62">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" href="live_region.md" aria-label="LiveRegion, public component, implemented"><rect class="cg-box" x="89.5" y="276.5" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="101.5" cy="287.5" r="4"/><text class="cg-name" x="135.5" y="305.5"><tspan x="135.5">Live</tspan><tspan x="135.5" dy="20">Region</tspan></text></a></g></svg>
</div>
<figcaption>List, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Button](button.md), [Icon](icon.md), [LiveRegion](live_region.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/text-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { List, type ListProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `ordered` | `boolean` | An `ol` instead of a `ul`. `start`, `reversed` and `type` are for an ordered list. `false` by default. |
| `plain` | `boolean` | No markers and no indent. `false` by default. |
| `divided` | `boolean` | Draw a divider between adjacent items. `false` by default. |
| `size` | `1` to `6` | The spacing step between items; 2 by default. |
| `itemPadding` | `1` to `6` | Logical block padding inside each direct item; none by default. |
| `children` | snippet | The application's `li` elements. List renders no item of its own. |
| `class` | `string` | A class added to the list. |

Every other attribute goes on the list element.

Instead of `children`, a list can take its items as data. List then renders one `li` per item:

| Prop | Type | Meaning |
|---|---|---|
| `items` | `readonly T[]` | The items, in order. |
| `key` | `(item: T) => string \| number` | Each item's identity, stable and unique among the items. An item keeps its elements when the array changes. |
| `content` | snippet of the item | The item's main content. Required. |
| `secondary` | snippet of the item | Content beneath the main content, such as a description, in secondary text. |
| `icon` | snippet of the item | A decorative icon at the item's start. It is hidden from assistive technology and must not be interactive. |
| `actions` | snippet of the item | Controls at the end of the content row. |
| `reorder` | `{ label: (item: T) => string; onReorder: (items: readonly T[]) => void; disabled?: boolean }` | Enables reordering. Supply each item's name for the controls and announcements. The callback receives a new array in the proposed order. To accept a move, assign the order to `items` synchronously. |

A list takes either `children` or `items`, never both. Annotate typed props as `ListProps<T>`.

## Layout

The items stack with the chosen step between them, and the list has no margin, so the parent spaces it. A marked list keeps the browser's indent for its markers.

With `divided`, a decorative line sits at the start of each direct `li` that immediately follows another `li`. The list keeps its spacing, markers and native numbering. A nested list can opt into its own dividers.

With `itemPadding`, each direct `li` receives logical block padding at the chosen spacing step. Omitting it leaves items unpadded. The list's own padding, gap, dividers, markers and any nested list's items stay unchanged.

An item from `items` keeps its marker. Its icon sits at its start, and its actions sit at the end of the content's row. When the content and actions do not fit side by side, the actions wrap beneath the content, still at the end. The secondary content is beneath both. A region that an item's snippet leaves empty takes no space, so one item can have actions or a description while another has none. The content can shrink to fit, but a long unbroken string or wide content inside it needs its own wrapping.

With `reorder` and at least two items, each item has a drag grip and Move up and Move down buttons after its actions. The buttons accept a click, tap, Space or Enter. Set `reorder.disabled` to disable the buttons and hide the grips. While reordering is enabled, the unavailable direction at either end stays focusable so that a move can keep focus on the same button. Items keep their original keys.

## Example

Excerpts of the playground example, checked against it by the test suite. The plain list spaces links so each stays a comfortable target. The ordered list continues from step 3 and draws a divider between the two steps.

```svelte
<List plain size={4} aria-label={copy('related', 'Related')}>
  <li><Link href="#/primitives/text-foundations">{copy('access', 'Access policies')}</Link></li>
```

```svelte
<List ordered divided start={3} data-testid="text-steps">
  <li>{copy('chooseReading', 'Choose a reading state.')}</li>
  <li>
    {copy('turnOn', 'Turn on versioning.')}
    <ul>
      <li>{copy('openStation', 'Open station settings.')}</li>
      <li>{copy('enableSave', 'Enable versioning and save.')}</li>
    </ul>
  </li>
</List>
```

On the stylesheet path:

```svelte
    <ul class="hielo-list hielo-list--plain hielo-list--size-3" role="list">
```

A list of items with dividers, named by the heading before it. A fixed rule has no icon, link or Edit button, and only some rules have a note.

```svelte
    <List
      divided
      itemPadding={padItems ? 3 : undefined}
      items={rules}
      key={(rule) => rule.id}
      aria-labelledby="text-rules-heading"
      data-testid="text-rules"
    >
```

A second data-driven list lets the user change rule priority.

```svelte
    <List
      ordered
      divided
      items={priorityRules}
      key={(rule) => rule.id}
      reorder={{
        label: (rule) => rule.name,
        onReorder: (next) => (priorityIds = next.map((rule) => rule.id)),
        disabled: disableReorder,
      }}
      aria-labelledby="text-priority-heading"
      data-testid="text-priority"
    >
      {#snippet content(rule)}{rule.name}{/snippet}
    </List>
```

The complete example is `project/apps/playground/src/primitives/TextFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write a `ul` or `ol` with these classes:

| Class | Meaning |
|---|---|
| `hielo-list` | The list, items spaced by step 2. |
| `hielo-list--plain` | No markers and no indent; add `role="list"` with it. |
| `hielo-list--divided` | Draws a divider between adjacent items. |
| `hielo-list--size-1`, `-3`, `-4`, `-5`, `-6` | Another spacing step between items. |
| `hielo-list--item-padding-1`, `-2`, `-3`, `-4`, `-5`, `-6` | Logical block padding inside each direct item. |
| `hielo-list-item` | Inside an `li`: the item's layout. |
| `hielo-list-item__icon` | First in `hielo-list-item`, with `aria-hidden="true"`: the icon. |
| `hielo-list-item__main` | Next in `hielo-list-item`: the content row and the secondary content. |
| `hielo-list-item__row` | First in `__main`: the content and the actions. |
| `hielo-list-item__content` | First in `__row`: the content. |
| `hielo-list-item__actions` | After `__content`: the actions. |
| `hielo-list-item__secondary` | After `__row`: the secondary content. |

An item with an icon, content, actions and a description:

```html
<ul class="hielo-list" aria-label="Lifecycle rules">
  <li>
    <div class="hielo-list-item">
      <div class="hielo-list-item__icon" aria-hidden="true">⚙</div>
      <div class="hielo-list-item__main">
        <div class="hielo-list-item__row">
          <div class="hielo-list-item__content">Archive logs</div>
          <div class="hielo-list-item__actions"><button type="button">Edit</button></div>
        </div>
        <div class="hielo-list-item__secondary">Deep-freezes readings after 30 days.</div>
      </div>
    </div>
  </li>
</ul>
```

## Accessibility

- List is a native list, so assistive technology announces it and its number of items.
- A plain list carries `role="list"`, because WebKit stops exposing a list as a list when its markers are removed.
- Give a list an `aria-label`, or point `aria-labelledby` at a visible heading, when its purpose is not clear from the text before it. `aria-describedby` points at further description text. These are the native attributes, set on the list element.
- An item's icon is decorative. Put status or meaning in its content or secondary content.
- An item's content comes before its actions in reading and Tab order. When reordering is enabled, the move buttons follow the actions and successful moves announce the item's name and new position.
- A list of standalone links or controls needs step 4 or more between items, so each target keeps 24 pixels of room in the compact density.
