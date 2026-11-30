# Menu

An action menu opens a list of commands. It can include a separate button for the primary action. It follows the WAI-ARIA menu button pattern and opens in the browser's top layer, so no container can clip it.

<!-- hielo:component Menu -->

<!-- hielo:graph begin one-hop Menu -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Menu">
<div class="cg-viewport" aria-label="Menu: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 317" width="736" height="317" role="group" aria-label="Menu: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Menu-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="257.9">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="Menu" d="M391.9,70 L404.3,152.9" marker-end="url(#cg-arrow-one-hop-Menu-wide)"/><path class="cg-edge" data-from="Menu" data-to="MenuCore" d="M400.8,194.9 L376.8,270.9" marker-end="url(#cg-arrow-one-hop-Menu-wide)"/><path class="cg-edge" data-from="ResourceTable" data-to="Menu" d="M581.9,104.9 L460.5,152.9" marker-end="url(#cg-arrow-one-hop-Menu-wide)"/><path class="cg-edge" data-from="TreeBody" data-to="Menu" d="M204.4,104.9 L345.6,152.9" marker-end="url(#cg-arrow-one-hop-Menu-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="303.8" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="315.8" cy="39" r="4"/><text class="cg-name" x="388.8" y="57"><tspan x="388.8">ButtonGroup</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="../table/overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="550" y="62.9" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="562" cy="73.9" r="4"/><text class="cg-name" x="635" y="91.9"><tspan x="635">ResourceTable</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="TreeBody" data-users="MoveDialog ResourceTree" data-uses="Button CollectionEmptyState ErrorState ExpandToggle Icon LiveRegion Menu Skeleton Spinner StatusIndicator" href="../architecture/internal_components.md#treebody" aria-label="TreeBody, internal component, implemented"><rect class="cg-box" x="57.6" y="62.9" width="170" height="42"/><rect class="cg-inner" x="60.6" y="65.9" width="164" height="36"/><circle class="cg-glyph" cx="69.6" cy="73.9" r="4"/><text class="cg-name" x="142.6" y="91.9"><tspan x="142.6">TreeBody</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Menu" data-users="ButtonGroup ResourceTable TreeBody" data-uses="MenuCore" role="img" aria-label="This component: Menu, public component, implemented"><rect class="cg-box" x="322.4" y="152.9" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="334.4" cy="163.9" r="4"/><text class="cg-name" x="407.4" y="181.9"><tspan x="407.4">Menu</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="MenuCore" data-users="Menu Menubar" data-uses="Button Icon" href="../architecture/internal_components.md#menucore" aria-label="MenuCore, internal component, implemented"><rect class="cg-box" x="285.2" y="270.9" width="170" height="42"/><rect class="cg-inner" x="288.2" y="273.9" width="164" height="36"/><circle class="cg-glyph" cx="297.2" cy="281.9" r="4"/><text class="cg-name" x="370.2" y="299.9"><tspan x="370.2">MenuCore</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 465" width="272" height="465" role="group" aria-label="Menu: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Menu-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="385.8">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ButtonGroup" data-to="Menu" d="M111.1,90 L160.9,260.8" marker-end="url(#cg-arrow-one-hop-Menu-narrow)"/><path class="cg-edge" data-from="Menu" data-to="MenuCore" d="M157.1,322.8 L125.5,398.8" marker-end="url(#cg-arrow-one-hop-Menu-narrow)"/><path class="cg-edge" data-from="ResourceTable" data-to="Menu" d="M201.3,180 L178.7,260.8" marker-end="url(#cg-arrow-one-hop-Menu-narrow)"/><path class="cg-edge" data-from="TreeBody" data-to="Menu" d="M92.4,212.8 L139.6,260.8" marker-end="url(#cg-arrow-one-hop-Menu-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="ButtonGroup" data-users="" data-uses="Button Icon Menu NavigableGroup ToggleButton Tooltip" href="button_group.md" aria-label="ButtonGroup, public component, implemented"><rect class="cg-box" x="56" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="68" cy="39" r="4"/><text class="cg-name" x="102" y="57"><tspan x="102">Button</tspan><tspan x="102" dy="20">Group</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ResourceTable" data-users="" data-uses="Button CollectionEmptyState ColumnResizer Dialog EditableCell ErrorState ExpandToggle Icon LiveRegion Menu MoveDialog Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TableBody TableBodyCell TableHead TableHeaderCell TablePreferences TableRoot TableRow TextFilter" href="../table/overview.md" aria-label="ResourceTable, public component, implemented"><rect class="cg-box" x="164" y="118" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="129" r="4"/><text class="cg-name" x="210" y="147"><tspan x="210">Resource</tspan><tspan x="210" dy="20">Table</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="TreeBody" data-users="MoveDialog ResourceTree" data-uses="Button CollectionEmptyState ErrorState ExpandToggle Icon LiveRegion Menu Skeleton Spinner StatusIndicator" href="../architecture/internal_components.md#treebody" aria-label="TreeBody, internal component, implemented"><rect class="cg-box" x="16" y="150.8" width="92" height="62"/><rect class="cg-inner" x="19" y="153.8" width="86" height="56"/><circle class="cg-glyph" cx="28" cy="161.8" r="4"/><text class="cg-name" x="62" y="179.8"><tspan x="62">TreeBody</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Menu" data-users="ButtonGroup ResourceTable TreeBody" data-uses="MenuCore" role="img" aria-label="This component: Menu, public component, implemented"><rect class="cg-box" x="124" y="260.8" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="136" cy="271.8" r="4"/><text class="cg-name" x="170" y="289.8"><tspan x="170">Menu</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="MenuCore" data-users="Menu Menubar" data-uses="Button Icon" href="../architecture/internal_components.md#menucore" aria-label="MenuCore, internal component, implemented"><rect class="cg-box" x="66.6" y="398.8" width="92" height="62"/><rect class="cg-inner" x="69.6" y="401.8" width="86" height="56"/><circle class="cg-glyph" cx="78.6" cy="409.8" r="4"/><text class="cg-name" x="112.6" y="427.8"><tspan x="112.6">MenuCore</tspan></text></a></g></svg>
</div>
<figcaption>Menu, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [ButtonGroup](button_group.md), [ResourceTable](../table/overview.md), [TreeBody](../architecture/internal_components.md#treebody).
- Uses: [MenuCore](../architecture/internal_components.md#menucore).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/menu` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Menu, type MenuGroup, type MenuItem } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `label` | `string` | required | Names the menu and its trigger. An ordinary text trigger also draws the label. |
| `ariaLabel` | `string` | | A fuller accessible name for the menu trigger. For a text trigger, start with its visible label. |
| `items` | `(MenuItem \| MenuGroup)[]` | required without `loadOptions` | Commands, links, checkbox and radio items, optionally in groups with or without headings. |
| `loadOptions` | `(query: string, signal: AbortSignal) => Promise<readonly (MenuItem \| MenuGroup)[]>` | | Loads commands when the menu opens and when its search text changes. Supply this or `items`. |
| `searchable` | `boolean` | `false` | Opens with a search field for filtering action labels. |
| `onItemClick` | `(id: string) => void` | required | Runs the chosen command. |
| `primaryAction` | `{ text: string; ariaLabel?: string; onClick: () => void }` | | Adds a sibling button for the primary action. Use with a text trigger. |
| `onItemFollow` | `(item: MenuItem, event: MouseEvent) => void` | | Receives an ordinary link activation, including Enter or Space. Call `event.preventDefault()` to cancel navigation and keep the menu open. |
| `variant` | `'normal' \| 'primary'` | `'normal'` | Style for a text trigger or both buttons of a split Menu. |
| `icon` | `string` | | Shows only this glyph on the trigger, a name as [Icon](icon.md) takes it. Not with `swatch` or `variant`. |
| `swatch` | `string \| Color \| AdaptiveColor` | | Shows only a colour square on the trigger. Not with `icon` or `variant`. |
| `disabled`, `disabledReason` | | | As for [Button](button.md). |
| `returnFocus` | `() => HTMLElement \| undefined` | the trigger | Where focus goes when activation or Escape closes the menu. |

`MenuItem` is `{ id, text, ariaLabel?, description?, disabled?, disabledReason?, shortcut? }`, with an optional `icon` or `swatch` (never both; see [Icons, swatches and shortcuts](#icons-swatches-and-shortcuts)), and either a command or link, with `href?`, `target?` and `rel?`, or a checkbox or radio item, with `kind: 'checkbox' | 'radio'` and `checked?`. `MenuGroup` is `{ id, text?, items }`: a group with `text` shows it as a heading; a group without one is set off from its neighbours by separators, and an empty one is left out.

An item with an `href` is a native link. Activate it with Enter, Space, or an unmodified primary click to follow the destination and close the menu. Modified and middle clicks retain their native link behavior. Link items can set `target` and `rel`. The command callback `onItemClick` applies to items without an `href`.

## Expandable groups

Give a named group a `disclosure` with its current `expanded` state and an `onToggle(next)` callback. Click the group heading or activate it with Enter or Space to request a state change. The menu stays open and focus stays on the heading. When your application collapses a group while focus is on one of its items, focus moves to the heading. Collapsed items are skipped by the arrow keys and typeahead.

In the sharing example, Space changes the checkbox and collapses its group. The heading takes focus while the menu stays open.

```ts
let linkOptionsExpanded = $state(false);
let includeDetails = $state(false);
const sharing = $derived<MenuGroup[]>([
  {
    id: 'link-options',
    text: copy('linkOptions', 'Link options'),
    disclosure: {
      expanded: linkOptionsExpanded,
      onToggle: (expanded) => (linkOptionsExpanded = expanded),
    },
    items: [
      {
        id: 'include-details',
        text: copy('includeDetails', 'Include resource details'),
        kind: 'checkbox',
        checked: includeDetails,
      },
    ],
  },
]);

function share(id: string) {
  if (id === 'include-details') {
    includeDetails = !includeDetails;
    linkOptionsExpanded = false;
  }
  run(id);
}
```

```svelte
<Menu label={copy('share', 'Share')} items={sharing} onItemClick={share} />
```

## Checkbox and radio items

An item with `kind: 'checkbox'` or `kind: 'radio'` shows the `checked` state you give it, with a check mark when checked. Activating it reports its id through `onItemClick`, and you change `checked` in response. Enter or a click changes the item and closes the menu, as a command does; Space changes it and keeps the menu open, with focus on the item, so several options can be changed in a row.

Each group, with or without a heading, is one set of radio items: when a radio item reports, check it and uncheck the others in its group. A radio item that is already checked reports again and stays checked. Keep radio items in groups; loose radio items beside other entries are not supported. A checkbox or radio item is never a link.

## Icons, swatches and shortcuts

An item can show a decorative glyph before its text with `icon`, a name as [Icon](icon.md) takes it, or a small square of colour with `swatch`. A checkbox or radio item keeps its check mark first, then the icon or swatch. Neither is part of the item's accessible name, and a swatch is never announced, so put any meaning it carries in the text, such as "Red".

Item and trigger swatches accept CSS colour strings (including `var(--ink)` and system colours), fixed `Color` values, and `AdaptiveColor` values from `@wolfmcnally/color`. An adaptive swatch follows the used colour scheme on browsers with CSS `light-dark()` support, including a nested theme or an override of `--hielo-color-scheme`. Elsewhere it shows its light colour.

`shortcut` shows text such as "Ctrl+Z" at the end of the row. It is display only: binding the key is the application's job, and the menu does not react to it. The shortcut is not part of the item's name; it is read as the end of the item's description, after any secondary text. Typing a character never lands on an item by its shortcut. An item needs visible `text` to carry a shortcut: blank text with a shortcut is not supported.

A long shortcut wraps within at most 40% of the space beside the check and icon, so the label keeps the rest, and a label too long for its space wraps rather than run under the shortcut. In a right-to-left menu the shortcut sits at the left end of the row and keeps its own text direction. A disabled item shows its text and icon in the secondary text colour, which the shortcut always uses; a swatch keeps its colour, and the disabled reason says why the item is unavailable.

```ts
{ id: 'undo', text: 'Undo', shortcut: 'Ctrl+Z' },
{ id: 'paste', text: 'Paste', icon: 'copy', shortcut: 'Ctrl+V' },
{ id: 'red', text: 'Red', kind: 'radio', checked: colour === 'red', swatch: '#d1242f' },
```

## Authored item labels

Set `content` to a Svelte snippet to format an item's visible label. Use noninteractive inline markup and include the wording from `text` in the snippet. The menu uses `text` for typeahead and as the default accessible name, so a decorative prefix or badge stays out of both. An `ariaLabel` can add context. The menu still owns activation, the command or selection role, and any shortcut or secondary text.

The Display example gives Zoom a typographic marker:

```svelte
{#snippet zoomLabel()}
  <strong>Aa</strong> {copy('zoom', 'Zoom')}
{/snippet}
```

```ts
    {
      id: 'zoom',
      text: copy('zoom', 'Zoom'),
      content: zoomLabel,
      description: copy('zoomDescription', 'Changes the text size'),
      shortcut: 'Ctrl+=',
    },
```

## Icon and swatch triggers

A trigger can show only a glyph, with `icon`, or only a square of colour, with `swatch`, in place of its text, such as an editor toolbar's tool menu or ink colour. It takes the square icon-only shape of an [icon button](button.md) and has no chevron. `label` stays required: it is not drawn, but it names the trigger and the menu, and `ariaLabel`, when given, replaces it as the name. Give a label that says what the menu is for; a blank label is not supported.

A swatch is never announced. When its colour matters, say it in the name too, such as `ariaLabel="Ink colour, blue"`. The swatch shows whatever colour you give it, so change `swatch` when the choice it stands for changes. The opening, keyboard, focus return, disabled and `returnFocus` behaviour is the same as a text trigger's, and a trigger without `icon` or `swatch` is unchanged.

```svelte
<Menu label="Pen tools" icon="edit" items={tools} onItemClick={run} />
<Menu label="Ink colour" ariaLabel="Ink colour, {ink.text}" swatch={ink.colour} items={inks} onItemClick={choose} />
```

## Methods

With `bind:this`, `openMenu(anchor?, restoreFocus?)` opens the menu and focuses its search field when searchable, or its first enabled item otherwise. Pass an anchor to place the menu beside that element for this opening. Pass the invoking element as the second argument to return focus there on Escape or item activation. Otherwise focus returns to the `returnFocus` destination or the trigger.

## Example

Excerpts of the playground example, checked against it by the test suite:

```ts
const actions = $derived<(MenuItem | MenuGroup)[]>([
  {
    id: 'archive',
    text: copy('archive', 'Archive'),
    disabled: true,
    disabledReason: copy('archiveDisabled', 'Archiving is turned off'),
  },
  { id: 'open', text: copy('open', 'Open') },
  {
    id: 'edit',
    text: copy('edit', 'Edit'),
    items: [
      { id: 'rename', text: copy('rename', 'Rename') },
      {
        id: 'duplicate',
        text: copy('duplicate', 'Duplicate'),
        description: copy('duplicateDescription', 'Copies the resource and its tags'),
      },
      {
        id: 'move',
        text: copy('move', 'Move'),
        disabled: true,
        disabledReason: copy('moveDisabled', 'The resource is read-only'),
      },
    ],
  },
  {
    id: 'share',
    text: copy('share', 'Share'),
    items: [{ id: 'copy-link', text: copy('copyLink', 'Copy link') }],
  },
  { id: 'delete', text: copy('delete', 'Delete') },
]);
```

```ts
// The action owner reports the real outcome; the menu itself announces nothing.
function run(id: string) {
  resultId = id;
  announcer.announce(outcome(id));
}
```

```svelte
<Menu label={copy('actions', 'Actions')} items={actions} onItemClick={run} />
<Menu label={copy('display', 'Display')} items={display} onItemClick={change} />
<Menu label={copy('penTools', 'Pen tools')} icon="edit" items={tools} onItemClick={run} />
```

Checkbox and radio items in groups set off by separators, with the state they show. The menu returns focus to its trigger before it calls `onItemClick`, so a command that moves focus elsewhere, as Zoom moves it to the document, keeps it there:

```ts
const view = $state({ ruler: true, grid: false, fit: 'fit-width', theme: 'light' });
```

```ts
{
  id: 'show',
  items: [
    {
      id: 'ruler',
      text: copy('showRuler', 'Show ruler'),
      kind: 'checkbox',
      checked: view.ruler,
    },
    {
      id: 'grid',
      text: copy('showGrid', 'Show grid'),
      kind: 'checkbox',
      checked: view.grid,
      icon: 'grip',
      shortcut: "Ctrl+'",
    },
```

```ts
function change(id: string) {
  if (id === 'zoom') {
    documentArea?.focus();
  } else if (id === 'ruler' || id === 'grid') {
    view[id] = !view[id];
  } else if (id.startsWith('fit-')) {
    view.fit = id;
  } else {
    view.theme = id;
  }
  run(id);
}
```

An icon trigger and a swatch trigger, whose swatch shows the ink last chosen:

```svelte
<Menu label={copy('actions', 'Actions')} items={actions} onItemClick={run} />
<Menu label={copy('display', 'Display')} items={display} onItemClick={change} />
<Menu label={copy('penTools', 'Pen tools')} icon="edit" items={tools} onItemClick={run} />
<Menu
  label={copy('inkColour', 'Ink colour')}
  ariaLabel={copy('inkSelection', 'Ink colour, {colour}').replace('{colour}', inkText[chosen.id])}
  swatch={chosen.colour}
  items={[{ id: 'inks', items: inkItems }]}
```

### Split primary action

The primary button draws `primaryAction.text` and runs `primaryAction.onClick`. For a fuller accessible name, supply `primaryAction.ariaLabel` beginning with that text. Give the chevron button and popup a name that describes the alternatives, using `label` or `ariaLabel`. The two buttons are separate Tab stops. Escape returns focus to the chevron by default. Both buttons share `variant`, `disabled`, and `disabledReason`. A split Menu uses the text-trigger API.

```svelte
<Menu
  label={copy('openOptions', 'More open options')}
  variant="primary"
  primaryAction={{ text: copy('open', 'Open'), onClick: () => run('open') }}
  items={[{ id: 'preview', text: copy('preview', 'Preview') }]}
  onItemClick={run}
/>
```

### Asynchronous deployment actions

Try **Deployment actions** in the playground. Type **unavailable** for an empty result, then type **publish** to see the lookup fail once. Press Down Arrow to reach **Retry** and Enter to restart the same lookup. When **Publish release** appears, press Down Arrow and Enter to run it.

```ts
let publishLookupFails = true;

// The fixture stands in for a deployment service and lets delayed replies finish in any order.
async function loadDeploymentActions(query: string): Promise<readonly MenuItem[]> {
  const term = query.trim().toLowerCase();
  await new Promise<void>((resolve) => setTimeout(resolve, term === 'revision' ? 800 : 300));
  if (term === 'publish' && publishLookupFails) {
    publishLookupFails = false;
    throw new Error('Deployment actions are temporarily unavailable');
  }
  const actions: MenuItem[] = [
    { id: 'review-revision', text: copy('reviewRevision', 'Review pending revisions') },
    { id: 'publish-release', text: copy('publishRelease', 'Publish release') },
  ];
  return actions.filter((item) => item.text.toLowerCase().includes(term));
}
```

```svelte
<Menu
  label={copy('deploymentActions', 'Deployment actions')}
  searchable
  loadOptions={loadDeploymentActions}
  onItemClick={run}
/>
```

The complete example is `project/apps/playground/src/primitives/MenuExample.svelte`.

## Keyboard

| Key | Where | Action |
|---|---|---|
| Enter, Space, Down Arrow | Trigger | Opens the menu on its first enabled item. |
| Up Arrow | Trigger | Opens the menu on its last enabled item. |
| Down Arrow, Up Arrow | Menu | Next or previous item, wrapping at the ends. |
| Home, End | Menu | First or last item. |
| A character | Menu | Next item starting with the characters typed. |
| Enter, Space | Command or link item | Runs the item, closes the menu and returns focus to the trigger. |
| Enter | Checkbox or radio item | Changes it, closes the menu and returns focus to the trigger. |
| Space | Checkbox or radio item | Changes it once, even when held; the menu stays open and focus stays on the item. |
| Escape | Menu | Closes the menu and returns focus to the trigger. |
| Tab | Menu | Closes the menu; focus moves to the next control. |
| Shift+Tab | Menu | Closes the menu; focus moves to the trigger. |

Arrow keys combined with Ctrl, Alt, or Meta (Command on macOS) are available to the browser or application.

### Searchable actions

Set `searchable` on a Menu to open a named, nonmodal dialog containing a search field and the action list. Try **Searchable actions** in the playground’s Menu example. The field takes focus on open. Search matches words in the action labels as you type, ignoring case and accents, and keeps matching actions in their original order and groups. Matching actions in a collapsed group become available during search. Clearing the query restores the group’s original disclosure state.

Down Arrow or Up Arrow from the field moves to the first or last enabled match. Tab moves into the action list, Shift+Tab from the list goes back to the search field, and Tab from the list leaves the popup. Text editing keys stay in the field. Enter in the field leaves the popup open. Activate an action from the list to run it. Escape from either the field or the list closes the popup and restores focus. Reopening starts with an empty query.

### Asynchronous options

Supply `loadOptions` for actions that come from a service. The source receives the exact search text, or an empty string on open and for menus without a search field. The menu displays the source’s results in their returned order. Pass the abort signal to the service. The menu cancels superseded requests and ignores replies they send anyway. Applications own server matching and any request throttling.

The popup is a named dialog with a menu for its available actions. Loading, an empty result and a failed request have distinct status messages. Retry repeats the current query and leaves the popup open. When a focused action or Retry disappears, focus goes to the search field or, without a field, to the popup. Up and Down Arrow from there enter the available actions, including Retry. A reply keeps focus on the current control. Closing the menu clears the query.

## Accessibility

- An icon or swatch trigger is named by its `label`, or `ariaLabel` when given, and the menu takes the same name from it. Its glyph or swatch is hidden from assistive technology, and it has no chevron: `aria-haspopup="menu"` announces that it opens a menu.
- The menu is named by its trigger and each group by its heading. An item’s text is its accessible name by default. You can set `ariaLabel` to give similar actions more context, starting with the visible text. The secondary text or disabled reason remains the item’s accessible description.
- Checkbox and radio items are `menuitemcheckbox` and `menuitemradio` with `aria-checked`. Their check mark is decorative and hidden from assistive technology, so the state is read from `aria-checked`. A group without a heading is an unnamed `group`; the separators around it are `separator`s and never take focus.
- Typing a character moves to items by their text, whatever their kind; descriptions, check marks, icons, swatches and shortcuts are not matched.
- Unavailable items stay focusable and show their reason in the item itself, so the reason is readable without hovering. Activating one does nothing.
- When every item is unavailable, opening focuses the first so its reason can be read.
- The menu does not announce the outcome of a command: the code that runs it knows whether it succeeded, so it should announce the real result through an [announcer](live_region.md), as the example does.
- A click outside closes the menu and leaves focus where the click put it.
- A command item's text cannot be highlighted for copying. A link item's text, and every item's secondary text and disabled reason, can.

## Edge cases

- In a small viewport or at high zoom, the menu opens on the side with more room, is limited to the space available and scrolls its own items.
- Opened from the keyboard after the page was scrolled so that its trigger, or the element it was opened for, is out of view, the menu scrolls that element back into view first, so the menu opens in view.
- Opening another menu or popover closes this one.
