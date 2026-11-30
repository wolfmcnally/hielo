# ItemCard

One resource's card: a heading that names it, an optional selection control before the heading, actions beside it, the resource's labelled sections and any further content. It stands alone; [Cards](overview.md) composes it.

<!-- hielo:component ItemCard -->

<!-- hielo:graph begin one-hop ItemCard -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ItemCard">
<div class="cg-viewport" aria-label="ItemCard: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 282" width="736" height="282" role="group" aria-label="ItemCard: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ItemCard-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="223">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Cards" data-to="ItemCard" d="M413,70 L512.2,118" marker-end="url(#cg-arrow-one-hop-ItemCard-wide)"/><path class="cg-edge" data-from="ItemCard" data-to="Header" d="M522.9,160 L404.7,236" marker-end="url(#cg-arrow-one-hop-ItemCard-wide)"/><path class="cg-edge" data-from="ItemCard" data-to="SelectionControl" d="M569.7,160 L620.9,236" marker-end="url(#cg-arrow-one-hop-ItemCard-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Cards" data-users="" data-uses="Button CollectionEmptyState ErrorState Icon ItemCard LiveRegion Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TablePreferences TextFilter" href="overview.md" aria-label="Cards, public component, implemented"><rect class="cg-box" x="284.6" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="296.6" cy="39" r="4"/><text class="cg-name" x="369.6" y="57"><tspan x="369.6">Cards</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="ItemCard" data-users="Cards" data-uses="Header SelectionControl" role="img" aria-label="This component: ItemCard, public component, implemented"><rect class="cg-box" x="470.6" y="118" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="482.6" cy="129" r="4"/><text class="cg-name" x="555.6" y="147"><tspan x="555.6">ItemCard</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Header" data-users="Drawer ExpandableSection ItemCard SplitPanel" data-uses="" href="../foundations/header.md" aria-label="Header, public component, implemented"><rect class="cg-box" x="287" y="236" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="299" cy="247" r="4"/><text class="cg-name" x="372" y="265"><tspan x="372">Header</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="SelectionControl" data-users="Cards ItemCard ResourceTable" data-uses="" href="../architecture/internal_components.md#selectioncontrol" aria-label="SelectionControl, internal component, implemented"><rect class="cg-box" x="550" y="236" width="170" height="42"/><rect class="cg-inner" x="553" y="239" width="164" height="36"/><circle class="cg-glyph" cx="562" cy="247" r="4"/><text class="cg-name" x="635" y="265"><tspan x="635">SelectionControl</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 374" width="272" height="374" role="group" aria-label="ItemCard: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ItemCard-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="263">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Cards" data-to="ItemCard" d="M144.3,90 L97.1,138" marker-end="url(#cg-arrow-one-hop-ItemCard-narrow)"/><path class="cg-edge" data-from="ItemCard" data-to="Header" d="M98.9,200 L177.8,276" marker-end="url(#cg-arrow-one-hop-ItemCard-narrow)"/><path class="cg-edge" data-from="ItemCard" data-to="SelectionControl" d="M65.8,200 L62.9,307.4" marker-end="url(#cg-arrow-one-hop-ItemCard-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Cards" data-users="" data-uses="Button CollectionEmptyState ErrorState Icon ItemCard LiveRegion Pagination PropertyFilter SelectionControl Skeleton StatusIndicator TablePreferences TextFilter" href="overview.md" aria-label="Cards, public component, implemented"><rect class="cg-box" x="128.7" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="140.7" cy="39" r="4"/><text class="cg-name" x="174.7" y="57"><tspan x="174.7">Cards</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="ItemCard" data-users="Cards" data-uses="Header SelectionControl" role="img" aria-label="This component: ItemCard, public component, implemented"><rect class="cg-box" x="20.7" y="138" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="32.7" cy="149" r="4"/><text class="cg-name" x="66.7" y="167"><tspan x="66.7">ItemCard</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Header" data-users="Drawer ExpandableSection ItemCard SplitPanel" data-uses="" href="../foundations/header.md" aria-label="Header, public component, implemented"><rect class="cg-box" x="164" y="276" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="287" r="4"/><text class="cg-name" x="210" y="305"><tspan x="210">Header</tspan></text></a><a class="cg-node cg-internal cg-implemented" data-name="SelectionControl" data-users="Cards ItemCard ResourceTable" data-uses="" href="../architecture/internal_components.md#selectioncontrol" aria-label="SelectionControl, internal component, implemented"><rect class="cg-box" x="16" y="307.4" width="92" height="62"/><rect class="cg-inner" x="19" y="310.4" width="86" height="56"/><circle class="cg-glyph" cx="28" cy="318.4" r="4"/><text class="cg-name" x="62" y="336.4"><tspan x="62">Selection</tspan><tspan x="62" dy="20">Control</tspan></text></a></g></svg>
</div>
<figcaption>ItemCard, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [Cards](overview.md).
- Uses: [Header](../foundations/header.md), [SelectionControl](../architecture/internal_components.md#selectioncontrol).
<!-- hielo:graph end -->

Live example: the playground page `#/cards` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ItemCard, type ItemCardProps, type ItemCardSection, type ItemCardSelection } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `title` | snippet | The heading's content, which names the card. |
| `label` | `string` | Names the card in place of its heading, for a heading whose content is not plain text, such as a link. |
| `level` | `1` to `6` | The heading's level in the page outline; 3 by default. |
| `sections` | `ItemCardSection[]` | `{ id, header, content }`, shown as a description list in order. `content` is text or a snippet. |
| `section` | snippet of a section | Renders a section that has no `content` of its own. |
| `description` | snippet | Supporting text below the heading, outside the card's accessible name. |
| `actions` | snippet | Controls beside the heading, outside it. |
| `selection` | `ItemCardSelection` | `{ type, checked, label, onToggle }`, with optional `name`, `disabled` and `disabledReason`: a native checkbox or radio before the heading whose state is the owner's. `onToggle` receives whether Shift was held. |
| `media` | snippet | Artwork above the heading, within the card's usual inset. |
| `headerPadding` | `'normal' \| 'none'` | Outer inset around the heading, selection and actions. Defaults to `'normal'`. |
| `contentPadding` | `'normal' \| 'none'` | Outer inset around the sections and body. Defaults to `'normal'`. |
| `footerPadding` | `'normal' \| 'none'` | Outer inset around the footer. Defaults to `'normal'`. |
| `children` | snippet | Content after the sections. |
| `footer` | snippet | Supplementary content following the sections and any body content. |
| `class` | `string` | A class added to the root. |

Every other attribute goes on the root `article`.

## Example

The playground example at `#/cards` uses the following card. Under **Remove card padding**, select Header, Content or Footer to remove that region's outer inset independently. The gaps between regions stay in place.

```svelte
<ItemCard
  onclick={activateItemCard ? openReportFromSurface : undefined}
  headerPadding={flush.header ? 'none' : 'normal'}
  contentPadding={flush.content ? 'none' : 'normal'}
  footerPadding={flush.footer ? 'none' : 'normal'}
  sections={[
    { id: 'type', header: t('type', 'Type'), content: 'csv' },
    { id: 'size', header: t('size', 'Size'), content: formatSize(18_200, locale.format) },
    {
      id: 'class',
      header: t('reading-state', 'Reading state'),
      content: t('raw', 'Raw'),
    },
  ]}
  selection={{
    type: 'checkbox',
    checked: pinned,
    label: t('pin-report', 'Pin report-001.csv'),
    onToggle: () => (pinned = !pinned),
  }}
>
  {#snippet media()}
    <div
      class="inventory-preview"
      role="img"
      aria-label={t('inventory-preview', 'Inventory increased on each of the last three days')}
    >
      <span></span><span></span><span></span>
    </div>
  {/snippet}
  {#snippet title()}
    {#if activateItemCard}
      <Button bind:element={reportTrigger} aria-haspopup="dialog" onclick={openReport}>
        report-001.csv
      </Button>
    {:else}
      report-001.csv
    {/if}
  {/snippet}
  {#snippet description()}{t('daily-inventory', 'Daily inventory report')}{/snippet}
  {#snippet actions()}
    {#if activateItemCard}
      <Link href="data:text/csv,name%2Csize%0Areport-001.csv%2C18200" download="report-001.csv">
        {t('download', 'Download')}
      </Link>
    {:else}
      <Button>{t('download', 'Download')}</Button>
    {/if}
  {/snippet}
  <p class="note">{t('generated-inventory', 'Generated from the object inventory.')}</p>
  {#snippet footer()}{t('last-modified', 'Last modified on 1 November 2026.')}{/snippet}
</ItemCard>
```

The complete example is `project/apps/playground/src/cards/CardsExample.svelte`.

## Open a Card From Its Surface

A standalone card can use its title for the primary action and its article's `onclick` to extend that action to the plain surface. Use a native button for an action such as opening a dialog, or a link for navigation. The card keeps its article and heading semantics. The title control is the keyboard target.

Open the playground at `/?item-card-activation#/cards` and find **One item card**. Click the note below the report details or use Enter or Space on the report title to open its details. The **Download** link and **Pin report-001.csv** checkbox each perform their own action. You can also drag to select text without opening the report.

The example sends an ordinary primary click on the surface and native activation of the title button to the same open function. Its surface handler checks the click path for the controls the example renders and leaves text selection alone. If you compose other controls, include them in that check. For a navigation card, preserve the title link's native navigation and modifier behavior. [Cards](overview.md) uses `entireCardClickable` for selection, so give the same surface only one pointer action.

## Accessibility

- The card is an `article` named by its heading, or by `label` when given; choose `level` from the page's outline.
- The actions and artwork sit outside the heading, so they never join the card's name.
- Give informative artwork a text alternative, such as a meaningful `alt` on an `img`. Use `alt=""` on decorative images or hide purely decorative SVGs with `aria-hidden="true"`.
- The selection control needs its own `label`, such as "Select" and the resource's name; a disabled one stays focusable so its reason is read.
- A selected card has a second accent border, so selection does not rest on the checkbox alone.
