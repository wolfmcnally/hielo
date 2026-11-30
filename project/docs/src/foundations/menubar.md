# Menubar

A row of action menus for an application's commands, such as File, Edit and View. It is not a site's top navigation.

<!-- hielo:component Menubar -->

<!-- hielo:graph begin one-hop Menubar -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Menubar">
<div class="cg-viewport" aria-label="Menubar: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="Menubar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Menubar-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Menubar" data-to="MenuCore" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-Menubar-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Menubar" data-users="" data-uses="MenuCore" role="img" aria-label="This component: Menubar, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Menubar</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="MenuCore" data-users="Menu Menubar" data-uses="Button Icon" href="../architecture/internal_components.md#menucore" aria-label="MenuCore, internal component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42"/><rect class="cg-inner" x="286" y="149" width="164" height="36"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">MenuCore</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 192" width="272" height="192" role="group" aria-label="Menubar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Menubar-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Menubar" data-to="MenuCore" d="M136,70 L136,146" marker-end="url(#cg-arrow-one-hop-Menubar-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Menubar" data-users="" data-uses="MenuCore" role="img" aria-label="This component: Menubar, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Menubar</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="MenuCore" data-users="Menu Menubar" data-uses="Button Icon" href="../architecture/internal_components.md#menucore" aria-label="MenuCore, internal component, implemented"><rect class="cg-box" x="90" y="146" width="92" height="42"/><rect class="cg-inner" x="93" y="149" width="86" height="36"/><circle class="cg-glyph" cx="102" cy="157" r="4"/><text class="cg-name" x="136" y="175"><tspan x="136">MenuCore</tspan></text></a></g></svg>
</div>
<figcaption>Menubar, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [MenuCore](../architecture/internal_components.md#menucore).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/menubar` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Menubar, type MenubarMenu } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `ariaLabel` | `string` | required | The menubar's accessible name. |
| `menus` | `MenubarMenu[]` | required | `{ id, text, items }` per menu; `items` are [Menu](menu.md)'s items and groups, including [checkbox and radio items](menu.md#checkbox-and-radio-items), [icons, swatches and shortcuts](menu.md#icons-swatches-and-shortcuts) and separated groups. |
| `onItemClick` | `(itemId: string, menuId: string) => void` | required | Runs the chosen command. |
| `onItemFollow` | `(item: MenuItem, event: MouseEvent, menuId: string) => void` | | Receives a [Menu link activation](menu.md#props) and identifies its menu. |
| `class` | `string` | | A class on the menubar. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<button type="button" class="plain">{copy('before', 'Before the menubar')}</button>
<Menubar ariaLabel={copy('editor', 'Editor')} {menus} onItemClick={run} />
<button type="button" class="plain">{copy('after', 'After the menubar')}</button>
<p>{copy('result', 'Last result:')} <span data-testid="menubar-result">{result}</span></p>
```

The complete example is `project/apps/playground/src/primitives/MenubarExample.svelte`.

## Keyboard

| Key | Where | Action |
|---|---|---|
| Tab, Shift+Tab | Anywhere | Into and out of the menubar, which is one tab stop; from an open menu, closes it and leaves the menubar. |
| Right, Left Arrow | Menubar | The menu drawn to the right or left, wrapping; in right-to-left text, Left is the next menu. |
| Home, End, a character | Menubar | First, last, or next menu starting with the characters typed. |
| Enter, Space, Down Arrow | Menubar | Opens the menu on its first enabled item. |
| Up Arrow | Menubar | Opens the menu on its last enabled item. |
| Right, Left Arrow | Open menu | Closes it and opens the menu drawn to the right or left, wrapping. |
| Escape | Open menu | Closes it and returns focus to its menubar item. |
| Enter | Checkbox or radio item | Changes it, closes the menu and returns focus to its menubar item. |
| Space | Checkbox or radio item | Changes it once, even when held; the menu stays open and focus stays on the item. |

Arrow keys combined with Ctrl, Alt, or Meta (Command on macOS) are available to the browser or application.

Inside an open menu the other keys are [Menu](menu.md)'s; running an item closes the menu and returns focus to its menubar item, except Space on a checkbox or radio item, which changes it in place.

## Pointer

A click on a menubar item opens its menu, and a second click closes it. While a menu is open, moving the mouse onto another menubar item opens that menu instead, focuses its first enabled item and makes that item the menubar's tab stop, as desktop menu bars do; a first click on it then keeps it open, and a later click closes it. With no menu open, hovering opens nothing. A touch or pen does not switch menus by moving; a tap opens a menu as a click does. The mouse does not switch menus while characters typed in the open menu are still being matched.

## Accessibility

- The bar is a `menubar` of `menuitem`s, each opening a `menu` named by it (the WAI-ARIA menubar pattern).
- One menu is open at a time.
- The bar's menu names are control text and cannot be highlighted for copying; the text around the bar can.
- As with [Menu](menu.md), the menubar does not announce a command's outcome; the code that runs it should.

## Edge cases

- The bar wraps onto more lines when it runs out of room.
- A menu opens below its item, or above it when there is no room below.
