# ButtonGroup

A toolbar of icon actions, file pickers, toggles, dropdowns and authored controls. Action, file-picker and toggle tooltips show the button's name and shortcut hint or why it is unavailable.

<!-- hielo:component ButtonGroup -->

<!-- hielo:graph begin one-hop ButtonGroup -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ButtonGroup">
<div class="cg-viewport" aria-label="ButtonGroup: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 291" width="736" height="291" role="group" aria-label="ButtonGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ButtonGroup-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="Button" d="M372,70 L165.9,146" marker-end="url(#cg-arrow-one-hop-ButtonGroup-wide)"/><path class="cg-edge" data-from="ButtonGroup" data-to="Icon" d="M465.7,70 L598.3,146" marker-end="url(#cg-arrow-one-hop-ButtonGroup-wide)"/><path class="cg-edge" data-from="ButtonGroup" data-to="Menu" d="M418.9,70 L382.1,146" marker-end="url(#cg-arrow-one-hop-ButtonGroup-wide)"/><path class="cg-edge" data-from="ButtonGroup" data-to="NavigableGroup" d="M443.7,70 C507.3,159.8 554.4,214.6 585.3,234.2 L602.1,245" marker-end="url(#cg-arrow-one-hop-ButtonGroup-wide)"/><path class="cg-edge" data-from="ButtonGroup" data-to="ToggleButton" d="M389.8,70 C308.8,114.1 259,146.5 240.4,167 C222.7,186.6 189.6,212.6 141.1,245" marker-end="url(#cg-arrow-one-hop-ButtonGroup-wide)"/><path class="cg-edge" data-from="ButtonGroup" data-to="Tooltip" d="M439.5,70 C460.8,114.1 471.5,146.5 471.5,167 L471.5,178.8 C471.5,194.6 449.4,216.6 405.2,244.8 L404.9,245" marker-end="url(#cg-arrow-one-hop-ButtonGroup-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" role="img" aria-label="This component: ButtonGroup, public component, implemented"><rect class="cg-box" x="344" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="356" cy="39" r="4"/><text class="cg-name" x="429" y="57"><tspan x="429">ButtonGroup</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="23.9" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="35.9" cy="157" r="4"/><text class="cg-name" x="108.9" y="175"><tspan x="108.9">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="550" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="562" cy="157" r="4"/><text class="cg-name" x="635" y="175"><tspan x="635">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Menu" data-users="ButtonGroup ResourceTable TreeBody" data-uses="MenuCore" href="menu.md" aria-label="Menu, public component, implemented"><rect class="cg-box" x="287" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="299" cy="157" r="4"/><text class="cg-name" x="372" y="175"><tspan x="372">Menu</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="NavigableGroup" data-users="ButtonGroup" data-uses="" href="navigable_group.md" aria-label="NavigableGroup, public component, implemented"><rect class="cg-box" x="550" y="245" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="562" cy="256" r="4"/><text class="cg-name" x="635" y="274"><tspan x="635">NavigableGroup</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ToggleButton" data-users="ButtonGroup" data-uses="Button" href="toggle_button.md" aria-label="ToggleButton, public component, implemented"><rect class="cg-box" x="23.9" y="245" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="35.9" cy="256" r="4"/><text class="cg-name" x="108.9" y="274"><tspan x="108.9">ToggleButton</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Tooltip" data-users="ButtonGroup TruncatedText" data-uses="" href="tooltip.md" aria-label="Tooltip, public component, implemented"><rect class="cg-box" x="287" y="245" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="299" cy="256" r="4"/><text class="cg-name" x="372" y="274"><tspan x="372">Tooltip</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 487" width="272" height="487" role="group" aria-label="ButtonGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ButtonGroup-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="Button" d="M152.6,90 L193.4,166" marker-end="url(#cg-arrow-one-hop-ButtonGroup-narrow)"/><path class="cg-edge" data-from="ButtonGroup" data-to="Icon" d="M119.4,90 L78.6,166" marker-end="url(#cg-arrow-one-hop-ButtonGroup-narrow)"/><path class="cg-edge" data-from="ButtonGroup" data-to="Menu" d="M133.7,90 L131.5,120.2 C125.5,201.7 115.8,251.6 102.3,269.8 L84.9,293.3" marker-end="url(#cg-arrow-one-hop-ButtonGroup-narrow)"/><path class="cg-edge" data-from="ButtonGroup" data-to="NavigableGroup" d="M134.7,90 L133.7,110.8 C126.2,283.5 114.1,381.1 97.3,403.9 L84.9,420.6" marker-end="url(#cg-arrow-one-hop-ButtonGroup-narrow)"/><path class="cg-edge" data-from="ButtonGroup" data-to="ToggleButton" d="M138.3,90 L140.5,120.2 C146.5,201.7 156.2,251.6 169.7,269.8 L187.1,293.3" marker-end="url(#cg-arrow-one-hop-ButtonGroup-narrow)"/><path class="cg-edge" data-from="ButtonGroup" data-to="Tooltip" d="M137.3,90 L138.3,110.8 C145.8,283.5 157.9,381.2 174.7,403.9 L187.1,420.6" marker-end="url(#cg-arrow-one-hop-ButtonGroup-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" role="img" aria-label="This component: ButtonGroup, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Button</tspan><tspan x="136" dy="20">Group</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="164" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="177" r="4"/><text class="cg-name" x="210" y="195"><tspan x="210">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="16" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="177" r="4"/><text class="cg-name" x="62" y="195"><tspan x="62">Icon</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Menu" data-users="ButtonGroup ResourceTable TreeBody" data-uses="MenuCore" href="menu.md" aria-label="Menu, public component, implemented"><rect class="cg-box" x="16" y="293.3" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="304.3" r="4"/><text class="cg-name" x="62" y="322.3"><tspan x="62">Menu</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="NavigableGroup" data-users="ButtonGroup" data-uses="" href="navigable_group.md" aria-label="NavigableGroup, public component, implemented"><rect class="cg-box" x="16" y="420.6" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="431.6" r="4"/><text class="cg-name" x="62" y="449.6"><tspan x="62">Navigable</tspan><tspan x="62" dy="20">Group</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ToggleButton" data-users="ButtonGroup" data-uses="Button" href="toggle_button.md" aria-label="ToggleButton, public component, implemented"><rect class="cg-box" x="164" y="293.3" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="304.3" r="4"/><text class="cg-name" x="210" y="322.3"><tspan x="210">Toggle</tspan><tspan x="210" dy="20">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Tooltip" data-users="ButtonGroup TruncatedText" data-uses="" href="tooltip.md" aria-label="Tooltip, public component, implemented"><rect class="cg-box" x="164" y="420.6" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="431.6" r="4"/><text class="cg-name" x="210" y="449.6"><tspan x="210">Tooltip</tspan></text></a></g></svg>
</div>
<figcaption>ButtonGroup, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Button](button.md), [Icon](icon.md), [Menu](menu.md), [NavigableGroup](navigable_group.md), [ToggleButton](toggle_button.md), [Tooltip](tooltip.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/toolbars` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ButtonGroup, type ButtonGroupItem } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `ariaLabel` | `string` | required | The toolbar's accessible name. |
| `items` | `readonly ButtonGroupItem[]` | required | Actions and labeled subgroups, in order. |
| `onItemClick` | `(id: string, pressed?: boolean) => void` | required | Receives an action's ID or a toggle's ID and requested pressed state. |
| `class` | `string` | | A class on the toolbar. |

Each built-in action has `id` and `text`, plus optional `disabled` and `disabledReason`. `text` names the button. Icon items also have an [Icon](icon.md) name in `icon`. Action, file-picker and toggle tooltips repeat the name and show any `shortcut` hint, such as `Ctrl+E`. Bind those keys in your application.

Pass `pressed: true` or `pressed: false` to make an item a toggle. Activating it calls `onItemClick(id, !pressed)` once. Update the item's `pressed` value to accept the request, or leave it as it is to decline. You can also update the value independently of an activation. Set `pressedIcon` to use a different glyph while pressed. The accessible name stays the same in both states.

Omit `menu`, `filePicker`, `pressed` and `pressedIcon` to make an ordinary action. Activating it calls `onItemClick(id)`.

Give an item a `menu` with `items` and `onItemClick` to make an icon-only [Menu](menu.md). The menu callback receives the selected entry's ID. If the menu includes links, `menu.onItemFollow` can observe ordinary link activation. The dropdown uses Menu's trigger and disabled behavior. Put shortcut hints on the individual menu entries.

The popup opens in the top layer, so it can extend beyond a toolbar or a container that clips its contents. The menu shifts inside the viewport and can open above its trigger when there is more room there. Long menus scroll within the popup.

## Native file picker

An item with `filePicker: { onpick, accept?, multiple? }` opens the platform's file chooser from the toolbar button. Activate it with a click, Enter or Space. The button keeps its place in the toolbar, so arrows work again when the chooser closes. A successful pick passes the selected files to `onpick(files)`. Canceling leaves the application's result as it was. The application owns the files and can pick the same file again.

For example, this item from the Toolbars playground accepts more than one text file:

```ts
{
  id: 'pick-files',
  text: locale.messages.files.chooseFiles,
  icon: 'sort-ascending',
  filePicker: {
    accept: '.txt',
    multiple: true,
    onpick: (files) => {
      pickedFiles = files;
      filePicks += 1;
    },
  },
}
```

## Clipboard actions

Give an item a unique `id` and a `control` snippet to supply its own named toolbar button and feedback. The control owns its name, disabled state and activation. Use [CopyToClipboard](copy_to_clipboard.md) for clipboard writes, localized confirmation and manual fallback. Keep one toolbar button per authored item so the arrow-key order matches the item order.

```svelte
{#snippet copyRecord()}
  <CopyToClipboard text="record-north-ridge" copyLabel={copy('copyRecord', 'Copy record ID')} />
{/snippet}

{#snippet copyReference()}
  <CopyToClipboard text="ref-north-ridge" copyLabel={copy('copyReference', 'Copy reference')} />
{/snippet}

<ButtonGroup
  ariaLabel={copy('recordActions', 'Record actions')}
  items={[
    { id: 'copy-record', control: copyRecord },
    { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh' },
    { id: 'copy-reference', control: copyReference },
  ]}
  onItemClick={run}
/>
```

Use Left and Right Arrow to reach a copy button, then press Enter or Space. Successful copies leave focus on the button. If the browser refuses the write while focus is still on the button, the fallback moves focus to a read-only field with the attempted value selected. Copy it with your platform shortcut, then press Shift+Tab to return to the toolbar button. The field is a separate tab stop while it is shown.

The complete example is `project/apps/playground/src/primitives/ToolbarExample.svelte`.

## Example

Excerpts of the playground example, checked against it by the test suite:

```ts
const items: ButtonGroupItem[] = $derived([
  { id: 'edit', text: copy('edit', 'Edit'), icon: 'edit', shortcut: 'Ctrl+E' },
  { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh', shortcut: 'Ctrl+R' },
  {
    id: 'insert',
    text: copy('insert', 'Insert'),
    icon: 'chevron-down',
    menu: {
      items: [
        { id: 'table', text: copy('table', 'Table') },
        { id: 'image', text: copy('image', 'Image') },
      ],
      onItemClick: run,
    },
  },
  { id: 'settings', text: copy('settings', 'Settings'), icon: 'settings' },
  {
    id: 'follow',
    text: copy('followLog', 'Follow log'),
    icon: 'log',
    pressed: following,
    pressedIcon: 'check',
    shortcut: 'Ctrl+L',
    disabled: followingLocked,
    disabledReason: copy('followingLocked', 'Following is locked'),
  },
```

```svelte
<ButtonGroup ariaLabel={copy('resourceActions', 'Resource actions')} {items} onItemClick={run} />
```

The Region dropdown shows this in a narrow wrapper with `overflow: clip`. At a narrow browser width, open Region, press End to reach the last item, then press Escape to return to the Region button.

```svelte
<div class="viewport-menu-demo" data-testid="toolbar-viewport-clip">
  <ButtonGroup ariaLabel={menuCopy('region', 'Region')} items={viewportMenu} onItemClick={run} />
</div>
```

### Group related actions

Use a subgroup entry with an `id`, a visible `label` and an `items` array of actions. You can mix subgroups and individual actions in one toolbar. Empty subgroups are omitted. Give every action and subgroup a stable ID unique within the toolbar. Keep the same action ID when its label, position or subgroup changes.

In the Log actions example, press Right Arrow from Reload to Settings, then Right Arrow to Follow log. Press Enter to move Follow log to Active modes. The same action keeps keyboard focus and exposes its pressed state. Press Space to move it back.

```ts
let groupedFollowing = $state(false);
const groupedLogActions: ButtonGroupItem[] = $derived.by(() => {
  const follow = {
    id: 'follow',
    text: copy('followLog', 'Follow log'),
    icon: 'log',
    pressed: groupedFollowing,
    pressedIcon: 'check',
  };
  return [
    { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh' },
    {
      id: 'display',
      label: copy('displayOptions', 'Display options'),
      items: [
        { id: 'settings', text: copy('settings', 'Settings'), icon: 'settings' },
        ...(groupedFollowing ? [] : [follow]),
      ],
    },
    {
      id: 'active-modes',
      label: copy('activeModes', 'Active modes'),
      items: groupedFollowing ? [follow] : [],
    },
  ];
});

function runLogAction(id: string, pressed?: boolean) {
  if (id === 'follow' && pressed !== undefined) {
    groupedFollowing = pressed;
  } else {
    run(id, pressed);
  }
}
```

```svelte
<ButtonGroup
  ariaLabel={copy('logActions', 'Log actions')}
  items={groupedLogActions}
  onItemClick={runLogAction}
/>
```

The complete example is `project/apps/playground/src/primitives/ToolbarExample.svelte`.

## Keyboard

Like [NavigableGroup](navigable_group.md), the toolbar has one tab stop. Right and Left Arrow move between buttons across subgroup boundaries, mirrored in right-to-left layouts. Home and End move to the first and last buttons. Enter or Space activates the focused button. On a dropdown trigger, Enter, Space or Down Arrow opens the menu at its first available item. Up Arrow opens it at the last. The menu handles its own navigation. Escape and command activation return focus to the trigger. Inside the menu, Tab closes it and moves to the next control outside the toolbar. Shift+Tab closes it and returns to the trigger.

## Accessibility

- A subgroup exposes its `label` as the group name. Each built-in button takes its accessible name from its own `text`. An authored control supplies its own name. An action, file picker or toggle's [Tooltip](tooltip.md) supplies its description.
- A toggle exposes its current state through `aria-pressed`.
- Unavailable actions and toggles stay focusable with `aria-disabled`. A disabled dropdown stays focusable when it has a reason, so the reason can be read. An authored control follows the disabled behavior of its own button.

## Edge cases

- The group wraps onto more lines when it runs out of room.
