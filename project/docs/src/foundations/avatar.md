# Avatar

A person's or agent's picture, initials, or a generic person glyph, in a circle the height of a control. The initials or the glyph stand in until the picture loads, and stay visible if there is no picture or it fails to load.

<!-- hielo:component Avatar -->

<!-- hielo:graph begin one-hop Avatar -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Avatar">
<div class="cg-viewport" aria-label="Avatar: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="Avatar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Avatar-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Avatar" data-to="Icon" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-Avatar-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Avatar" data-users="" data-uses="Icon" role="img" aria-label="This component: Avatar, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Avatar</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">Icon</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 192" width="272" height="192" role="group" aria-label="Avatar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Avatar-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Avatar" data-to="Icon" d="M136,70 L136,146" marker-end="url(#cg-arrow-one-hop-Avatar-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Avatar" data-users="" data-uses="Icon" role="img" aria-label="This component: Avatar, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Avatar</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="90" y="146" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="157" r="4"/><text class="cg-name" x="136" y="175"><tspan x="136">Icon</tspan></text></a></g></svg>
</div>
<figcaption>Avatar, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Icon](icon.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/text-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Avatar, type AvatarProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `src` | `string` | The picture's address. It fills the circle, cropped to it, in place of the initials. |
| `srcset` | `string` | Candidate image addresses with native density or width descriptors. The browser can select a candidate even when `src` is absent. |
| `sizes` | `string` | Native source-size hints for candidates with width descriptors. |
| `crossorigin` | `'anonymous' \| 'use-credentials' \| ''` | Native cross-origin request mode. |
| `referrerpolicy` | `ReferrerPolicy` | Native referrer policy for the image request. |
| `loading` | `'eager' \| 'lazy'` | Native loading hint. |
| `initials` | `string` | The first two characters are shown, each whole, so a combining mark or a letter outside the Basic Multilingual Plane is never split. Without them, or with only spaces, the avatar shows the `user` [icon](icon.md). |
| `ariaLabel` | `string` | The image's accessible name. Without one, or with only spaces, the avatar is decorative. |
| `class` | `string` | A class added to the root. |

Avatar owns its `role`, `aria-label`, `aria-labelledby` and `aria-hidden`, which `ariaLabel` decides. The image inputs go on the inner `img`. Other supported attributes go on the root `span`.

The avatar shows its initials or the person glyph while the selected picture is loading, including while a lazy image waits to approach the viewport. Changing a source, the size hints, or the cross-origin or referrer policy shows the fallback while the browser loads the new selection. The server renders the fallback first. If the picture has already loaded when hydration runs, the avatar shows it as soon as it hydrates.

## Example

Excerpts of the playground example, checked against it by the test suite. A decorative avatar beside the name it stands for, then named avatars on their own. The portrait supplies candidates for standard and high-density displays. The other avatars show initials, a fallback for a failed picture, and the person glyph.

```svelte
<div class="owner">
  <Avatar initials="AH" />
  <span>
    {copy('maintenance', 'Astrid Holm maintains {station}').replace(
      '{station}',
      'harbour-station',
    )}
  </span>
</div>
<SpaceBetween direction="horizontal" size={2}>
  {#each watchers as [initials, name, src, srcset] (name)}
    <Avatar {src} {srcset} {initials} ariaLabel={name} />
  {/each}
  <Avatar ariaLabel={copy('unassigned', 'Unassigned')} />
</SpaceBetween>
```

On the stylesheet path:

```svelte
      <span class="hielo-avatar" aria-hidden="true">AH</span>
```

The complete example is `project/apps/playground/src/primitives/TextFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write `<span class="hielo-avatar">` around the initials, or around `<img class="hielo-avatar__image" src="…" alt="">` for a picture, with `role="img"` and an `aria-label`, or with `aria-hidden="true"` beside a visible name. The person glyph and the automatic switch from fallback to picture are Svelte only. A server-rendered Svelte avatar keeps its fallback until hydration.

## Accessibility

- With an `ariaLabel`, the avatar is an image with that name and its initials or picture are not read separately: the picture has an empty `alt`, so it never adds a second name. Without one it is hidden from assistive technology, which is right when the name is already beside it. It is never both.
- The initials are on the accent colour in the text-on-accent colour, the pair the primary button uses, so they keep their contrast in both themes.
- Avatar is not interactive; to make one a control, put it inside a [Button](button.md) or [Link](link.md) that carries the name.
