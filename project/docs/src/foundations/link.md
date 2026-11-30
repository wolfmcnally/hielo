# Link

A native link in Hielo's link style. Every attribute the application sets, `href`, `rel`, `target` and `download` included, goes on the `a`.

<!-- hielo:component Link -->

<!-- hielo:graph begin one-hop Link -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Link">
<div class="cg-viewport" aria-label="Link: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 342" width="736" height="342" role="group" aria-label="Link: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Link-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="BreadcrumbGroup" data-to="Link" d="M349,90 L267.8,138" marker-end="url(#cg-arrow-one-hop-Link-wide)"/><path class="cg-edge" data-from="Link" data-to="Icon" d="M237.5,200 L291.9,276" marker-end="url(#cg-arrow-one-hop-Link-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="BreadcrumbGroup" data-users="" data-uses="Button Link Popover" href="../navigation/breadcrumb_group.md" aria-label="BreadcrumbGroup, public component, implemented"><rect class="cg-box" x="316.4" y="28" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="328.4" cy="39" r="4"/><text class="cg-name" x="401.4" y="57"><tspan x="401.4">Breadcrumb</tspan><tspan x="401.4" dy="20">Group</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Link" data-users="BreadcrumbGroup" data-uses="Icon" role="img" aria-label="This component: Link, public component, implemented"><rect class="cg-box" x="130.4" y="138" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="142.4" cy="149" r="4"/><text class="cg-name" x="215.4" y="167"><tspan x="215.4">Link</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="229" y="276" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="241" cy="287" r="4"/><text class="cg-name" x="314" y="305"><tspan x="314">Icon</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 402" width="272" height="402" role="group" aria-label="Link: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Link-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="303">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="BreadcrumbGroup" data-to="Link" d="M136.1,110 L175.9,158" marker-end="url(#cg-arrow-one-hop-Link-narrow)"/><path class="cg-edge" data-from="Link" data-to="Icon" d="M191.7,240 L157.8,316" marker-end="url(#cg-arrow-one-hop-Link-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="BreadcrumbGroup" data-users="" data-uses="Button Link Popover" href="../navigation/breadcrumb_group.md" aria-label="BreadcrumbGroup, public component, implemented"><rect class="cg-box" x="56" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="68" cy="39" r="4"/><text class="cg-name" x="102" y="57"><tspan x="102">Bread-</tspan><tspan x="102" dy="20">crumb</tspan><tspan x="102" dy="20">Group</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Link" data-users="BreadcrumbGroup" data-uses="Icon" role="img" aria-label="This component: Link, public component, implemented"><rect class="cg-box" x="164" y="158" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="169" r="4"/><text class="cg-name" x="210" y="187"><tspan x="210">Link</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="93.5" y="316" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="105.5" cy="327" r="4"/><text class="cg-name" x="139.5" y="345"><tspan x="139.5">Icon</tspan></text></a></g></svg>
</div>
<figcaption>Link, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [BreadcrumbGroup](../navigation/breadcrumb_group.md).
- Uses: [Icon](icon.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/text-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Link, type LinkProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `external` | `boolean` | A link to another site: a decorative glyph after the text, a description for assistive technology, and a new tab by default. `false` by default. |
| `externalDescription` | `string` | Optional custom description for an external link. Blank or omitted text uses the localized description for the actual target. |
| `variant` | `default` or `navigation` | The default is always underlined. Navigation links underline on hover, keyboard focus, or activation. |
| `children` | snippet | The link's text. |
| `class` | `string` | A class added to the `a`. |

An external link gets `target="_blank"` unless the application sets its own `target` or a `download`. Link never sets `rel`: browsers already open a `_blank` link without an opener, and a `noreferrer` of Link's own would override the application's referrer policy, so `rel` is the application's to set. An external link's description is the locale's `links.newTab`, "Opens in a new tab", when its target is `_blank` in any letter case, and `links.external`, "External link", otherwise; replace either through [`HieloLocale`](localization.md).

Use the navigation variant in a recognizable list of links. Use the default underline for links within prose, where it distinguishes links from nearby text.

Keep `externalDescription` accurate for the destination and target. It affects the link’s accessible description and has no effect on navigation.

## Typography and external links

Link inherits the surrounding typography. Use the anchor’s `class` or `style` attribute to set type with theme tokens such as `--hielo-font-size-3` and `--hielo-font-weight-strong`. For a custom colour, use a class so you can style the hover and focus states and keep the link distinguishable from surrounding text.

Use `external` to keep the decorative glyph and the localized accessible description together. An [IconProvider](icon_provider.md) can replace the `external` glyph for its descendants. Use `externalDescription` when the destination needs specific wording.

For a prominent destination link, give a native Link application-owned styling using the theme tokens. The [Button playground example](button.md#prominent-navigation) shows a primary-styled link to a different page.

## Client-side navigation

Keep `href` on the link so it works before JavaScript runs and retains the browser's link actions. `Link` passes the native `onclick` event through to the anchor. In an application with a router, intercept only a route it owns, on an unmodified primary activation. This includes Enter on a focused link.

Check `event.defaultPrevented`, `event.button` and the Alt, Control, Command and Shift flags. Leave downloads and links targeting another browsing context to the browser. Call `event.preventDefault()` synchronously when the router takes over. Leave the event alone in other cases so the browser can follow the original address or apply the user's modifier action.

The [BreadcrumbGroup example](../navigation/breadcrumb_group.md#example) shows the same router handler with a native `Link` and with `BreadcrumbGroup`'s `onfollow` callback.

## Example

Excerpts of the playground example, checked against it by the test suite. An ordinary link, a download and an external link, in a plain [List](list.md):

```svelte
<List plain size={4} aria-label={copy('related', 'Related')}>
  <li><Link href="#/primitives/text-foundations">{copy('access', 'Access policies')}</Link></li>
  <li>
    <Link href={inventory} download="harbour-station.csv">
      {copy('export', 'Export inventory')}
    </Link>
  </li>
  <li>
    <Link
      href="https://example.com/station-guide"
      external
      style="font-size: var(--hielo-font-size-3); font-weight: var(--hielo-font-weight-strong)"
    >
      {copy('stationGuide', 'Station guide')}
    </Link>
  </li>
```

On the stylesheet path:

```svelte
{#each copy('maintenance', 'Astrid Holm maintains {station}').split(/(\{station\})/) as part, index (index)}
  {#if part === '{station}'}
    <a class="hielo-link" href="#/primitives/text-foundations">harbour-station</a>
  {:else}{part}{/if}
{/each}
```

The complete example is `project/apps/playground/src/primitives/TextFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then give an `a` the class `hielo-link`. Add `hielo-link--navigation` for the navigation variant. For an external link, add the glyph and the description yourself.

## Accessibility

- Link is a native `a`, so it is a link to assistive technology, focusable and followed with Enter, with the theme's focus ring.
- An external link's description is a hidden element the link names in `aria-describedby`, after any descriptions the application gives it; an `aria-label` the application sets names the link and leaves the description in place.
- The glyph is decorative; the description says where the link is meant to open, and never claims a new tab for a link whose target keeps it in its tab. A download with an explicit `_blank` target is described as opening a new tab, since a browser may navigate rather than download a cross-origin file.
- Links inside [TextContent](text_content.md) take the same colours and focus ring without being Link components.
